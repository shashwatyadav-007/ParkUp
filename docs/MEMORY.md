# Project Memory

**Purpose:** the current state of the project, loaded at the start of every session. Keep it under 100 lines; move history to the [iteration logs](iterations/).

**Last updated:** 2026-12-16

## Stage

**Iteration 0 (engineering environment) is complete.** The owner closed it on 2026-12-16; see [its log](iterations/ITERATION_00.md).

**Iteration 1 (application foundation) is built. An independent review requires one change before merging.** It is on branch `feat/app-foundation`, not pushed or merged; see [its log](iterations/ITERATION_01.md). Anything outside that scope is not approved: no authentication, reservations, payments, Socket.IO or analytics, and no package beyond the approved list. Do not change the MongoDB configuration.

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

## In progress

Iteration 1: the independent review's findings, one major and four minor, are open in [its log](iterations/ITERATION_01.md#independent-review-2026-12-16).

## Pending features

In suggested order; the order is not yet approved.

1. Authentication and roles
2. Facilities and slots
3. Reservations with double-booking prevention, together with slot deactivation
4. Live availability
5. Operator check-in and check-out

## Next priorities

1. Owner decides on the review findings, then on merging and closing Iteration 1.
2. Plan Iteration 2.
3. Before authentication: ADR-0007, ADR-0008 and KI-010. Before facilities and slots: KI-003 and KI-009.
4. Before reservations: ADR-0006, ADR-0011, the policy values, the deactivation and overstay policies, and KI-004 to KI-008.
5. Before live availability: ADR-0009. Before any deployment: ADR-0012.

## Not yet verified

- CT-1 to CT-20 and RT-1 have not been written or run. RT-2 passes.
- The slot lock through the real Node.js driver and Mongoose, during failover, and with a lost commit response.
- Whether Mongoose's `connection.transaction()` passes on a retry time limit. Its published types do not list one; the driver's `withTransaction` accepts `timeoutMS`.
- MongoDB Compass connecting to the ParkUp instance on port 27018.
- The documented shutdown command typed in Compass. The same server command, sent by a script, works.
- Native Argon2id on the production runtime.

## Technical knowledge

Verified facts that are easy to get wrong. Add the date and how it was verified.

- A transaction that only reads and then inserts does not prevent double booking; it must also change a shared document. Setting a field to its current value does not count. (2026-12-16, trials in ADR-0005)
- Ignoring an expired hold is unsafe; it must be retired in the booking transaction, or a late confirmation double-books. (2026-12-16, trials in ADR-0005)
- The Node.js driver retries a transaction for up to 120 seconds by default, and does not retry duplicate-key errors. (2026-12-16, driver source)
- Node.js 24.19.0 on the development machine has working native Argon2id; it was added in 24.7.0. (2026-12-16, RFC 9106 vector; Node.js documentation)
- MongoDB transactions need a replica set. ParkUp's instance on port 27018 is one; the server on port 27017 is standalone. (2026-12-16, both servers queried)
- The server connects to the ParkUp instance through Mongoose 9.13 and Node.js driver 7.9, and mongodb-memory-server runs MongoDB 8.3.2 with working transactions. (2026-12-16, server run and RT-2)
- mongodb-memory-server has two races when a server is restarted. `server/tests/support/temporaryDatabase.js` works around both; use it rather than the library directly. (2026-12-16, repeated runs)
- TTL deletion runs about every 60 seconds with no timing guarantee. (2026-12-16, MongoDB manual)
- Socket.IO delivers at most once by default. (2026-12-16, Socket.IO documentation)
- Parallel operations inside a Mongoose transaction are undefined behaviour. (2026-12-16, Mongoose documentation)

## Lessons learned

- Repeat tests that involve processes or timing, and provoke failures on purpose. One passing run hid two races and a startup hang. (2026-12-16)
- The transaction rules covered races but not who was asking, so a repeated confirm could have returned another driver's reservation. Found by audit, before any code. When a rule says "return it", state to whom. (2026-12-16)
- The first expiry rule looked right on paper but allowed a double booking. Reasoning covered two bookings, not a booking against a confirmation. Try every pair of operations that touch the same slot before accepting a design. (2026-12-16)

## Where other state lives

Decisions: [DECISIONS.md](DECISIONS.md). Defects and debt: [KNOWN_ISSUES.md](KNOWN_ISSUES.md). Past iterations: [iterations/](iterations/).
