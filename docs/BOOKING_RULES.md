# Booking Rules

**Purpose:** the domain rules for reservations: invariants, states, transitions and concurrency obligations. This is the authority whenever booking behaviour is in question.

**Status:** §1, §2, §4, §5 and §8 are binding (ADR-0004 and ADR-0005, ACCEPTED). In §3, the states HELD, CONFIRMED, CANCELLED and EXPIRED are accepted through ADR-0005; check-in, check-out and no-show are PROPOSED. Policy values in §7 are PENDING APPROVAL.

## 1. Invariants

Each must hold at every instant, under any concurrency.

| ID | Invariant |
|---|---|
| INV-1 | For any slot, no two blocking reservations have overlapping windows |
| INV-2 | `startAt` is earlier than `endAt` |
| INV-3 | A reservation changes state only along the transitions in §3 |
| INV-4 | Terminal reservations never become blocking again |
| INV-5 | Notifications describe committed state only |
| INV-6 | The server's clock decides every time comparison; client time is never trusted |
| INV-7 | For any slot, no two reservations **stored** as HELD, CONFIRMED or CHECKED_IN overlap, even if a hold's time has passed |

INV-7 is stricter than INV-1 and does not depend on a clock, so it is the one that tests and the daily audit query check.

## 2. Overlap

Windows are half-open, `[startAt, endAt)`, and stored in UTC. Windows A and B overlap exactly when:

```
A.startAt < B.endAt  AND  A.endAt > B.startAt
```

So a booking ending at 10:00 and another starting at 10:00 do not conflict.

## 3. States

```mermaid
stateDiagram-v2
    [*] --> HELD: reserve
    HELD --> CONFIRMED: confirm
    HELD --> CANCELLED: cancel
    HELD --> EXPIRED: hold time passes
    CONFIRMED --> CHECKED_IN: check in
    CONFIRMED --> CANCELLED: cancel
    CONFIRMED --> NO_SHOW: grace period passes
    CHECKED_IN --> COMPLETED: check out
```

| State | Blocks the slot? | Terminal? |
|---|---|---|
| HELD | Yes, until `holdExpiresAt` | No |
| CONFIRMED | Yes | No |
| CHECKED_IN | Yes | No |
| COMPLETED, CANCELLED, EXPIRED, NO_SHOW | No | Yes |

| Transition | Who | Extra condition |
|---|---|---|
| reserve | Driver | Slot in service; window valid; within limits |
| confirm | Owning driver | Still stored as HELD, and the hold time has not passed |
| cancel | Owning driver, or operator of that facility | Before the cancellation cutoff (drivers only) |
| check in / check out | Operator of that facility | Check-in only within the permitted arrival period |
| expire / no-show | System | Time condition met |

## 4. Concurrency obligations

1. **The database decides.** An application-level "is it free?" check followed by a write is never sufficient, even inside a transaction. In-process locks do not count either: they fail with a second server process.
2. **One lock for everything.** Every operation that changes a reservation's status or window, or a slot's status, goes through the single slot-lock function (ADR-0005). That covers reserving, confirming, expiring, cancelling, checking in and out, no-shows, extending, deactivating and reactivating a slot, seed scripts and repairs. Nothing else writes to those fields.
3. **Transitions are also conditional updates.** The filter includes the expected current state, for example `{ _id, status: 'HELD', holdExpiresAt: { $gt: now } }`. No match means another actor got there first: return a conflict, never overwrite.
4. **Losing a race is a normal outcome.** Return `409`, not a 500.
5. **Creation is idempotent.** The same driver and idempotency key return the original reservation; the same key with a different request is rejected. The key is checked before overlaps and before the slot's status.
6. **Side effects follow the commit.** Socket events and email never run inside a transaction callback. The callback returns what to publish, so a retried attempt leaves nothing behind.
7. **Per-driver limits are races too.** Two requests for different slots do not conflict on a slot, so a limit on active bookings needs its own lock on the driver document, taken after the slot lock.
8. **Retries are bounded** by an explicit time limit. When it is reached, the operation fails with `503 RETRY_LATER`. The client may repeat the request with the same idempotency key.

## 5. Expiry

Once `holdExpiresAt` has passed, a hold can no longer be confirmed, and availability queries show the slot as free. The stored status changes to `EXPIRED` in one of two ways, both under the slot lock:

- a new booking for an overlapping window retires it in the same transaction, or
- the sweeper retires it later (ADR-0006).

A new booking never simply ignores a stale hold. It must retire it, because a delayed confirmation could otherwise still succeed.

## 6. Edge cases to settle in the specification of each feature

| Case | Current position |
|---|---|
| Confirm arrives as the hold expires | Settled: whichever transaction commits first wins. A late confirm gets `409 HOLD_EXPIRED` |
| How a client asks to start "now" | PENDING APPROVAL: the server must supply the time, because client time is not trusted |
| Driver overstays and the next booking is due | PENDING APPROVAL: no policy yet |
| Slot goes out of service with future bookings | PENDING APPROVAL: reject the change, or cancel and notify |
| Facility opening hours and daylight-saving changes | Store UTC; evaluate hours in the facility's time zone |

## 7. Policy parameters

All PENDING APPROVAL. Keep them in configuration, never as literals in code.

| Parameter | Suggested |
|---|---|
| Hold length | 5 minutes |
| Minimum / maximum duration | 30 minutes / 24 hours |
| How far ahead | 30 days |
| Time granularity | 15 minutes |
| Active reservations per driver | 3 |
| Driver cancellation cutoff | Until `startAt` |
| Early check-in / no-show grace | 15 minutes / 30 minutes |
| Transaction retry time limit | 3 seconds |

## 8. Transaction ordering

Part of ADR-0005. Every operation below has the same frame:

1. **Before the transaction:** validate input and check the role; a wrong role gets `FORBIDDEN`. For an operation on an existing reservation, or one that changes a slot's status, read that reservation or slot with a filter that includes the caller's permission, as described below. No match means `NOT_FOUND`: stop there, take no lock and reveal nothing. For a reservation, this read also gives the `slotId`, which never changes.
2. **Start:** primary reads, read concern `snapshot`, write concern `majority`.
3. **Lock:** increment `reservationVersion` on the slot and read back the slot. The filter is the slot's `_id`. When an operator changes a slot's status, it also includes the facility condition described under [Ownership](#ownership). It never includes the slot's status, so operations on an out-of-service slot still lock. No match means `NOT_FOUND`, and nothing is incremented.
4. **Read the clock**, after the lock and again on every attempt. A time taken earlier may be stale.
5. **Do the operation's steps**, one at a time, each with `session`.
6. **Commit.** Throwing a domain error aborts everything, including the lock increment.
7. **After the commit:** publish what the callback returned.

On a transient error the driver runs steps 2 to 6 again from the beginning, with fresh reads.

### Ownership

A *permitted caller* is the owning driver or, only where §3 allows it, an operator of that facility. System operations such as expiry have no caller.

- For reservations, the permission condition is part of every query on the reservation made for a caller: the read before the transaction, the update inside it, and any read that explains why the update matched nothing. The slot lock comes only after the first of these has matched.
- Missing and not permitted give the same answer, `NOT_FOUND`, whatever state the reservation is in.
- No reservation data is returned, and no state changes, until that condition has matched.
- For slot-status changes, the read before the transaction is not enough, because permission could be withdrawn in between. Inside the transaction, on every attempt:
  1. Read the facility, with `session`, requiring that the caller is permitted to operate it. No match means `NOT_FOUND`.
  2. Take the lock with both conditions in its filter, `{ _id: slotId, facilityId: <that facility> }`, and the usual `$inc`. No match means `NOT_FOUND`, and the slot is unchanged.

Who is permitted to operate a facility, and how that is stored, is decided in ADR-0008 (PROPOSED). These steps hold whatever it decides.

### Create a booking

1. Look up the driver and idempotency key. Same request: return the original. Different request: `IDEMPOTENCY_MISMATCH`.
2. Require the slot to be `ACTIVE`, otherwise `SLOT_UNAVAILABLE`.
3. Check time-based policy against the clock. Take the driver lock here if a per-driver limit applies.
4. Change overlapping holds whose time has passed to `EXPIRED`.
5. If any reservation stored as HELD, CONFIRMED or CHECKED_IN still overlaps: `SLOT_UNAVAILABLE`.
6. Insert as `HELD`, with `holdExpiresAt` set from the clock.

If the unique index rejects the key (error 11000), the same key was used at the same moment for another slot. The driver does not retry this. Read the original after the abort, then answer as in step 1.

### Confirm a hold

1. Update to `CONFIRMED` where `_id` and the owning driver match, status is `HELD` and `holdExpiresAt` is later than the clock.
2. If nothing matched, read the reservation again by `_id` **and** owning driver:
   - no match: `NOT_FOUND`
   - already `CONFIRMED`: return it as a success, since the first response may have been lost
   - `EXPIRED`, or a hold whose time has passed: `HOLD_EXPIRED`
   - anything else: `INVALID_STATE`

No new overlap check is needed: a hold still stored as HELD has kept its window, by INV-7.

### Expire a hold

1. Update to `EXPIRED` where status is `HELD` and `holdExpiresAt` is not later than the clock.
2. If nothing matched, do nothing. It was confirmed, cancelled or already expired.

Use one transaction per hold, so one failure does not undo the rest.

### Cancel a reservation

1. Update to `CANCELLED` where `_id` matches, the caller is permitted and status is `HELD` or `CONFIRMED`. For drivers, the cutoff is checked against the clock.
2. If nothing matched, read the reservation again by `_id` **and** the same permission condition:
   - no match: `NOT_FOUND`
   - already `CANCELLED`: return it as a success
   - past the cutoff: `BOOKING_POLICY_VIOLATION`
   - anything else: `INVALID_STATE`

The window becomes free at the commit, and not before.

### Deactivate a slot

The lock carries the facility condition. After it:

1. Change holds on this slot whose time has passed to `EXPIRED`.
2. Find reservations still stored as HELD, CONFIRMED or CHECKED_IN.
3. If there are any, apply the policy in §6, which is PENDING APPROVAL. Until it is decided, refuse with `INVALID_STATE`.
4. Set the slot to `OUT_OF_SERVICE`.

A booking running at the same moment either commits first and is found in step 2, or retries and finds the slot out of service.

### Other operations

Check-in, check-out and no-show (PROPOSED) use the same frame with one conditional update. Reactivating a slot sets it to `ACTIVE` under the lock, with the same facility condition as deactivating it.
