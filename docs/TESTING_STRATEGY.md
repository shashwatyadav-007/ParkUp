# Testing Strategy

**Purpose:** what must be tested, at which level, and the bar for passing.

**Status:** Required coverage is an engineering standard. Tools are ACCEPTED (ADR-0010) and installed in stages. Passing: CT-1, 2, 3, 4, 7, 9, 10, 11, 12, 13, 14, 15, 16, 18 and 20, in `server/tests/integration/reservationRaces.test.js`, and RT-2. These are all the tests applicable to create, confirm, cancel and deactivate. **Not written: CT-5, 6, 8, 17 and 19, which need operations that do not exist yet, and RT-1.** So no reservation feature is complete yet, as defined below.

## Levels

| Level | Covers | Uses |
|---|---|---|
| Unit | Pure logic: overlap, policies, transition rules, formatting | No database or network |
| Integration | Endpoint to database: validation, authorization, persistence, error shape | Real MongoDB in replica-set mode |
| Socket | Handshake, room access, events after commit | Real server and client |
| Component | What users see and do, including all four view states | Mocked network boundary |
| End-to-end | The few journeys that must never break | Full system |

Put most tests at unit and integration level. **Never mock MongoDB or Mongoose when testing reservation writes:** a mock cannot reproduce a race.

## Required concurrency tests

These protect the [booking invariants](BOOKING_RULES.md#1-invariants), and are required by ADR-0005. Which of them must pass before a merge, and which before a feature is complete, is set out [below](#when-each-test-is-mandatory).

All run against a real one-member replica set, **through Mongoose and the Node.js driver it bundles**, calling the service that production uses. The design trials recorded in ADR-0005 used a different client and do not count as passing any of these.

### When each test is mandatory

There are two separate gates.

**Before merging a change to reservation or slot-status writes:** every *applicable* test passes. A test is applicable once all the operations it uses exist, including any that the change itself adds. A change that adds an operation also adds the tests that become applicable. A missing or failing applicable test blocks the merge.

| Operations that exist | Tests that become applicable |
|---|---|
| Create | CT-1, 2, 3, 4, 11, 12, 13, 14, 15, 18, 20 |
| and confirm | CT-9, CT-10 |
| and expire, with the sweeper | CT-17; with confirm, CT-5 |
| and cancel | CT-16 |
| and deactivate | CT-7 |
| All five of the above | CT-19 |
| Cancel and check-in | CT-6 |
| The per-driver limit | CT-8 |

If an operation is built before create, CT-18 and CT-20 apply from that point.

**Before declaring a feature complete:** the full set below passes, whether or not each test was applicable to an earlier change.

| Tests | Must pass before |
|---|---|
| CT-1 to CT-5, CT-7, CT-9 to CT-20 | **Any** reservation feature is complete |
| CT-6 | Check-in is complete |
| CT-8 | The per-driver limit is complete, and before any public release, because [SECURITY.md](SECURITY.md#booking-abuse) requires the limit |

Creating, confirming, expiring and cancelling reservations and deactivating slots may be built and merged in steps, but none of them is complete until all 18 tests in the first row pass. By then every one of the 18 is applicable, so all of them must pass before each later merge too.

A test counts as passed only when it has been run and its result seen.

### Competing requests

| ID | Scenario | Expected |
|---|---|---|
| CT-1 | 50 simultaneous requests from different drivers, same slot and window | One `201`, 49 `409`, one blocking record |
| CT-2 | Simultaneous requests with partly overlapping windows | No two blocking records overlap |
| CT-3 | Adjacent windows, 09:00-10:00 and 10:00-11:00 | Both succeed |
| CT-6 | Cancel racing with check-in | One succeeds; the other gets `409` |
| CT-7 | Reserve racing with taking the slot out of service | Never both |
| CT-8 | One driver exceeding their limit across different slots | Limit holds |
| CT-16 | Cancel racing with a new reservation for the same window | The new one gets `201` or `409`; never an overlap. After the cancel commits, the window can be booked |
| CT-19 | Many clients mixing reserve, confirm, cancel, expire and deactivate, with clocks that disagree | No overlap at the end or in any snapshot taken during the run; no blocking reservation on an out-of-service slot |

### Holds and late confirmation

| ID | Scenario | Expected |
|---|---|---|
| CT-5 | Confirm racing with expiry | One outcome; state is consistent |
| CT-9 | Hold expires, another driver reserves the window, then the first confirms using a clock that is behind | `409 HOLD_EXPIRED`; the second reservation is untouched |
| CT-10 | Confirm commits while a competing reservation is partway through its transaction | The reservation retries, then gets `409`; the confirmed one stands |
| CT-17 | The sweeper racing with a reservation, and two sweepers racing each other | Each hold expires once, with one published change |

### Transactions and retries

| ID | Scenario | Expected |
|---|---|---|
| CT-11 | An error is raised after the insert but before commit | No new record; retired holds and `reservationVersion` return to their earlier values; nothing is published |
| CT-12 | A real write conflict forces at least one retry | The callback runs more than once; one record and one published change |
| CT-13 | Another session keeps the slot locked beyond the retry limit | `503 RETRY_LATER` within the limit, and no record. The same key succeeds once the lock is released |
| CT-14 | The commit succeeds but its response is lost | One record; the client's repeat returns it |
| CT-18 | Every operation in BOOKING_RULES §8 **that has been built**. Extend it in the same change that builds another. Check-in, check-out and no-show join only when they exist | Each commit raises `reservationVersion` by exactly one. A source check finds no other code writing reservation or slot status |
| CT-20 | The locking behaviour itself, once with the driver directly and once through Mongoose | An `$inc` lock conflicts with the `TransientTransactionError` label; a lock held before a stale read conflicts too; the configured time limit is really applied |

### Idempotency

| ID | Scenario | Expected |
|---|---|---|
| CT-4 | Same driver and idempotency key, sent at once | One record, same reservation returned |
| CT-15 | Same key repeated after success; same key with a different request; same key sent at once for two slots | Original returned, not `409`; `IDEMPOTENCY_MISMATCH`; one record in total |

### How to write them

- Start requests together with `Promise.all`, against the service or HTTP layer. Never use it inside a transaction.
- Afterwards, query the database and assert INV-7 directly. Counting responses is not enough.
- Repeat each race at least 20 times.
- For an exact order of events (CT-9, 10, 12, 13), control the steps with a second session rather than hoping for the timing.
- CT-14 needs a server fail point (`failCommand`), which requires MongoDB test commands to be enabled in the test server. Confirm this when writing it.
- Confirm the test can fail: temporarily remove the lock, or amendment 2 for CT-9, and watch it go red.

## Required runtime checks

| ID | Check | Expected |
|---|---|---|
| RT-1 | Argon2id from `node:crypto` against the RFC 9106 test vector, on every runtime used, including production | Exact match |
| RT-2 | The test database reports MongoDB 8.3.2, a replica set, and a working transaction | All true, otherwise the suite stops |

## Required negative tests

Each protected endpoint: no token, expired token, wrong role, another user's resource, invalid body, unknown field, and an operator-injection attempt.

Reservation ownership, for **both** confirm and cancel: a driver who does not own the reservation tries it while it is held, confirmed, cancelled and expired. If operators may cancel, repeat the cancel as an operator of another facility. Every attempt returns `404 NOT_FOUND` with no reservation data, the same body as for an ID that does not exist (apart from `requestId`), and leaves the reservation and `reservationVersion` unchanged.

Slot authorization, for **both** deactivating and reactivating: an operator of another facility tries it, and so does an operator whose permission is removed after the first check but before the transaction starts. Both get the same `404 NOT_FOUND` as for a slot that does not exist, and the slot's status and `reservationVersion` stay unchanged.

## Practices

- Tests never use a real database. A guard refuses every connection except to a temporary server that the test started itself; ports 27017 and 27018 can never be allowed. Do not bypass it.
- Tests are independent, run in any order, and create their own data.
- Control time with an injected clock. Do not use `sleep`; wait for a condition.
- A bug fix starts with a test that fails because of the bug.
- A flaky test is a defect: fix it or record it. Never just rerun it until it passes.
- Never weaken an assertion to make a test pass.

## Bar

PROPOSED: 80% line coverage on the server overall, and 100% branch coverage for reservation and authorization services. Coverage shows what was not tested; it does not prove quality.

## Commands

Run from the repository root.

| Command | Runs |
|---|---|
| `npm test` | All tests in every workspace |
| `npm test --workspace server` | Server tests only |
| `npm test --workspace client` | Client tests only |
| `npm test --workspace server -- src/app.test.js` | One file |

Unit tests sit beside the code they test. Server integration tests are in `server/tests/integration/`.

Tests run in random order and print their seed. To repeat an order, add `-- --sequence.seed=<seed>`.

The first run downloads MongoDB 8.3.2 (about 880 MB) into a cache in the user's home folder. Later runs reuse it.
