# Iteration 01: application foundation

**Status:** ACTIVE, approved by the owner on 2026-12-16
**Opened:** 2026-12-16  **Closed:** -
**Branch:** `feat/app-foundation`, from `24ee0b8`

## Goal

A developer can install ParkUp, start both parts, and see the frontend show live backend and database health.

## Approvals given

- ADR-0013: TypeScript for the frontend
- FR-SYS-1 and FR-SYS-2
- Packages, beyond the stack and ADR-0010:
  - Root: `@eslint/js`, `globals`, `eslint-config-prettier`, `eslint-plugin-react-hooks`, `typescript-eslint`
  - Server: `pino-http`
  - Client: `@vitejs/plugin-react`, `@tailwindcss/vite`, `typescript`, `@types/react`, `@types/react-dom`, `jsdom`, and `@types/node` if the Vite configuration needs it

Any other package needs the owner's approval. TanStack Query is deferred to the first screen that loads application data.

## Scope

| Task | Requirement | Status | Commit |
|---|---|---|---|
| 0. Decisions, log and branch | - | Done | `40c5fcf` |
| 1. Workspace and tooling | FR-SYS-1 | Done | `c0cbf23` |
| 2. Server configuration and middleware | FR-SYS-1 | Done | `9f1f5ad` |
| 3. MongoDB and Mongoose | FR-SYS-1 | Done | `1d293a5` |
| 4. Health endpoints | FR-SYS-2 | Done | `f417a6f` |
| 5. Server tests | FR-SYS-1, FR-SYS-2 | Done | `9425a40`, `c8a064c` |
| 6. Frontend foundation | FR-SYS-1 | Done | `14b0a71` |
| 7. Status page and component tests | FR-SYS-2 | Done | `8df74e6` |
| 8. README, documentation and review | FR-SYS-1 | Not started | |

**Excluded:** authentication, users, facilities, reservations, payments, Socket.IO, analytics, database models, deployment and CI. No concurrency test applies, because no reservation or slot code exists.

## Exit criteria

| # | Criterion | Met? | Evidence |
|---|---|---|---|
| 1 | From a fresh clone, following only the README, install, start, lint and test all work | | |
| 2 | Missing or invalid configuration stops the server with an error naming the setting, never its value | | |
| 3 | A standalone, wrongly named or unreachable database stops the server at startup with a clear message | | |
| 4 | `/health/live` returns `200` without touching the database | | |
| 5 | `/health/ready` returns `200` when the replica set has a writable primary | | |
| 6 | When the database is lost, readiness returns `503 SERVICE_UNAVAILABLE` within three seconds, liveness stays `200`, and readiness recovers with the database | | |
| 7 | An unknown URL or unexpected error returns the standard error shape with a `requestId` and no internal detail | | |
| 8 | CORS allows the configured client address and no other | | |
| 9 | The status page shows loading, ready, database unavailable and server unreachable correctly | | |
| 10 | Tests use their own database and refuse to run against ports 27017 or 27018, or the development database | | |

Format check, lint, type check, tests and build all pass, and the code review has no open blocker or major finding.

## Scope changes

None.

## Discoveries

- mongodb-memory-server 12 runs MongoDB 8.3.2 as a replica set, with working transactions through Mongoose.
- Restarting a whole replica set through that library fails at random, because it also reconfigures the set. The test helper restarts only the server process. Found because one run in three failed, not by the first passing run. A stress run of 25 restarts then exposed a second race, when a restart follows a stop immediately; the helper now waits for the old process to close.
- MongoDB fail points work in the test server, which CT-14 will need.

## Lessons learned

## Carried over
