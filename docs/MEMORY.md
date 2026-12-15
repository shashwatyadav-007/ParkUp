# Project Memory

**Purpose:** the current state of the project, loaded at the start of every session. Keep it under 100 lines; move history to the [iteration logs](iterations/).

**Last updated:** 2026-12-16

## Stage

**Iteration 0: engineering environment. Complete, awaiting owner review.**
Application development has **not** been approved. Do not write application code.

## Completed features

None.

## In progress

None.

## Pending features

In suggested order; the order is not yet approved.

1. Project scaffold, configuration and health checks
2. Authentication and roles
3. Facilities and slots
4. Reservations with double-booking prevention
5. Live availability
6. Operator check-in and check-out

## Next priorities

1. Owner decides the open ADRs: first 0003, 0004, 0005 and 0010, which block the first code.
2. Owner confirms the PROPOSED requirements and booking policy values.
3. Plan Iteration 1.

## Technical knowledge

Verified facts that are easy to get wrong. Add the date and how it was verified.

- A transaction that only reads and then inserts does not prevent double booking; it must also modify a shared document. (2026-12-16, MongoDB manual on transactions)
- MongoDB transactions need a replica set, and the local server is standalone. (2026-12-16, `mongod.cfg`; KI-001)
- TTL deletion runs about every 60 seconds with no timing guarantee. (2026-12-16, MongoDB manual)
- Socket.IO delivers at most once by default. (2026-12-16, Socket.IO documentation)
- Parallel operations inside a Mongoose transaction are undefined behaviour. (2026-12-16, Mongoose documentation)

## Lessons learned

None yet. Format: what happened, why, what to do differently.

## Where other state lives

Decisions: [DECISIONS.md](DECISIONS.md). Defects and debt: [KNOWN_ISSUES.md](KNOWN_ISSUES.md). Past iterations: [iterations/](iterations/).
