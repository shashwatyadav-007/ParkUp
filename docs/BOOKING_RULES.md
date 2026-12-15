# Booking Rules

**Purpose:** the domain rules for reservations: invariants, states, transitions and concurrency obligations. This is the authority whenever booking behaviour is in question.

**Status:** The invariants in §1 and obligations in §4 are binding engineering rules. The state model and policies are PROPOSED (ADR-0004, 0006, 0011 and §7).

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

## 2. Overlap

Windows are half-open, `[startAt, endAt)`, and stored in UTC. Windows A and B overlap exactly when:

```
A.startAt < B.endAt  AND  A.endAt > B.startAt
```

So a booking ending at 10:00 and another starting at 10:00 do not conflict.

## 3. States (PROPOSED)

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
| confirm | Owning driver | Hold has not expired |
| cancel | Owning driver, or operator of that facility | Before the cancellation cutoff (drivers only) |
| check in / check out | Operator of that facility | Check-in only within the permitted arrival period |
| expire / no-show | System | Time condition met |

## 4. Concurrency obligations

These bind whichever mechanism ADR-0005 settles on.

1. **The database decides.** An application-level "is it free?" check followed by a write is never sufficient, even inside a transaction. In-process locks do not count either: they fail with a second server process.
2. **Every path that creates or enlarges a blocking window uses the same protected operation:** reserving, extending, changing slot, operator-created bookings, seed scripts and repairs.
3. **Transitions are conditional updates.** The filter includes the expected current state, for example `{ _id, status: 'HELD', holdExpiresAt: { $gt: now } }`. No match means the transition was lost to another actor: return a conflict, never overwrite.
4. **Losing a race is a normal outcome.** Return `409 SLOT_UNAVAILABLE`, not a 500.
5. **Creation is idempotent.** The same driver and idempotency key return the original reservation; the same key with a different body is rejected.
6. **Side effects follow the commit.** Socket events and email never run inside a transaction callback, because callbacks may be retried.
7. **Per-driver limits are races too.** Two requests for different slots do not conflict on a slot, so a limit on active bookings needs its own guard on the driver.
8. **Taking a slot out of service** must use the same guard as booking it, so the two cannot cross.

## 5. Expiry

A hold stops blocking at `holdExpiresAt`, whether or not any job has run. Queries apply that rule directly; the sweeper only tidies state and publishes the change (ADR-0006).

## 6. Edge cases to settle in the specification of each feature

| Case | Current position |
|---|---|
| Confirm arrives as the hold expires | The conditional update decides; the late confirm gets `409 HOLD_EXPIRED` |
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
