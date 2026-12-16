# Project Memory

**Purpose:** the current state of the project, loaded at the start of every session. Keep it under 100 lines; move history to the [iteration logs](iterations/).

**Last updated:** 2026-12-16

## Stage

**Iteration 0 (engineering environment) is complete.** The owner closed it on 2026-12-16; see [its log](iterations/ITERATION_00.md).

**Iteration 1 (application foundation) is built. Both independent reviews' major findings are fixed.** It is on branch `feat/app-foundation`, not pushed or merged; see [its log](iterations/ITERATION_01.md). Do not change the MongoDB configuration.

**The MVP is built on the same branch, at the owner's request of 2026-12-16:** browsing, reserving, confirming, cancelling and demo data, then extended the same day into a Bengaluru platform: search, vehicles, cost estimates, references with QR codes, administration and Kannada. Deferred by the owner: payments, sensors, AI, analytics, advanced real-time features and deployment. No package was added.

## Development environment

ParkUp has its own MongoDB 8.3.2 on `127.0.0.1:27018`, replica set `rs0`. On 2026-12-16 it reached PRIMARY, and transaction commit and rollback tests passed using a throwaway script. On the same day it was shut down cleanly and started again: it returned to PRIMARY by itself with its data intact, and a running ParkUp server reconnected without a restart. It must be started by hand after a reboot; see [DEPLOYMENT.md](DEPLOYMENT.md#local-development). The MongoDB service on port 27017 is not ParkUp's: leave it alone.

## Approved decisions

- ADR-0003: `client/` and `server/` in npm workspaces
- ADR-0004: time-window bookings, including immediate ones
- ADR-0005: slot lock inside a MongoDB transaction, with four amendments and a defined step order
- ADR-0013: TypeScript in `client/` only, pinned to 6.0.x
- ADR-0010: supporting libraries, installed only when needed; native Argon2id; test database pinned to MongoDB 8.3.2

The stack (0001) and process (0002) were approved earlier. Everything else is open.

## Completed features

- Application foundation (FR-SYS-1, FR-SYS-2): server with validated configuration and health checks, client status page, tests. Not merged yet.
- MVP: search, facilities, slots and availability; vehicles; cost estimates; reserve, confirm, cancel and history; administration; `npm run seed`. Not "complete" as TESTING_STRATEGY defines it. Not merged yet.

## In progress

None.

## Pending features

In suggested order; the order is not yet approved.

1. Authentication and roles, replacing guest sessions (KI-011)
2. Expiry sweeper; per-driver limit; deciding what ends a past booking (KI-007, KI-013)
3. Live availability (the page now asks again every 15 seconds)
4. Operator check-in and check-out

## Next priorities

1. Owner reviews the MVP, confirms the policy values in `server/src/config/bookingPolicy.js` (the suggested ones are in use), and decides on merging and closing Iteration 1.
2. Plan Iteration 2.
3. Before authentication: ADR-0007, ADR-0008 and KI-010. Before facilities and slots: KI-003 and KI-009.
4. Before reservations are complete: ADR-0006, ADR-0011, the deactivation and overstay policies, and KI-004 to KI-008.
5. Before live availability: ADR-0009. Before any deployment: ADR-0012.

## Not yet verified

- CT-5, 6, 8, 17 and 19, and RT-1. The other concurrency tests pass.
- The slot lock during a real failover between nodes.
- MongoDB Compass connecting to the ParkUp instance on port 27018.
- The documented shutdown command typed in Compass. The same server command, sent by a script, works.
- Native Argon2id on the production runtime.
- The demonstration data's metro stations, landmarks and PIN codes, which were written from general knowledge, and the Kannada text (KI-014).

## Technical knowledge

Verified facts that are easy to get wrong. Add the date and how it was verified.

- A transaction that only reads and then inserts does not prevent double booking; it must also change a shared document. Setting a field to its current value does not count. (2026-12-16, trials in ADR-0005)
- Ignoring an expired hold is unsafe; it must be retired in the booking transaction, or a late confirmation double-books. (2026-12-16, trials in ADR-0005)
- The Node.js driver's `withTransaction` retries for 120 seconds, and in driver 7.9.1 its `timeoutMS` option **has no effect**. Use `server/src/utils/transaction.js`, which has its own limit. Duplicate-key errors are not retried. (2026-12-16, driver source, CT-13 and CT-20)
- Without the slot lock, 50 simultaneous requests double-booked in 20 of 20 rounds; with it, in none. (2026-12-16, through Mongoose)
- Mongoose changes `updatedAt` on existing documents in an upsert, even with only `$setOnInsert`. Pass `timestamps: false`. (2026-12-16, seed test)
- Node.js 24.19.0 on the development machine has working native Argon2id; it was added in 24.7.0. (2026-12-16, RFC 9106 vector; Node.js documentation)
- MongoDB transactions need a replica set. ParkUp's instance on port 27018 is one; the server on port 27017 is standalone. (2026-12-16, both servers queried)
- The server connects to the ParkUp instance through Mongoose 9.13 and Node.js driver 7.9, and mongodb-memory-server runs MongoDB 8.3.2 with working transactions. (2026-12-16, server run and RT-2)
- mongodb-memory-server has two races when a server is restarted. `server/tests/support/temporaryDatabase.js` works around both; use it rather than the library directly. (2026-12-16, repeated runs)
- TTL deletion runs about every 60 seconds with no timing guarantee. (2026-12-16, MongoDB manual)
- Socket.IO delivers at most once by default. (2026-12-16, Socket.IO documentation)
- Parallel operations inside a Mongoose transaction are undefined behaviour. (2026-12-16, Mongoose documentation)

## Lessons learned

- Before a browser test, check that ports 4000 and 5173 are free. One run used the owner's running server and database instead of its own. (2026-12-16)
- Repeat tests that involve processes or timing, and provoke failures on purpose. One passing run hid two races and a startup hang. (2026-12-16)
- The transaction rules covered races but not who was asking, so a repeated confirm could have returned another driver's reservation. Found by audit, before any code. When a rule says "return it", state to whom. (2026-12-16)
- The first expiry rule looked right on paper but allowed a double booking. Reasoning covered two bookings, not a booking against a confirmation. Try every pair of operations that touch the same slot before accepting a design. (2026-12-16)

## Where other state lives

Decisions: [DECISIONS.md](DECISIONS.md). Defects and debt: [KNOWN_ISSUES.md](KNOWN_ISSUES.md). Past iterations: [iterations/](iterations/).
