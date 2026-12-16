# Iteration 01: application foundation

**Status:** ACTIVE. All tasks are done. The findings of both [independent reviews](#independent-review-2026-12-16) are fixed; awaiting the owner's decision on merging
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
| 8. README, documentation and review | FR-SYS-1 | Done | `36dcdf9`, `d84acd5`, and the commit of this log |
| 9. Final verification, requested by the owner | FR-SYS-1, FR-SYS-2 | Done | `a37c4eb`, `b46ad19`, and the commit that records it |

**Excluded:** authentication, users, facilities, reservations, payments, Socket.IO, analytics, database models, deployment and CI. No concurrency test applies, because no reservation or slot code exists.

## Exit criteria

| # | Criterion | Met? | Evidence |
|---|---|---|---|
| 1 | From a fresh clone, following only the README, install, start, lint and test all work | Yes | Fresh clone on the same machine: install, format check, lint, type check, build, all tests, and both parts started with the page showing "Everything is working." Not tried on another computer |
| 2 | Missing or invalid configuration stops the server with an error naming the setting, never its value | Yes | `env.test.js`, `server.test.js`; run by hand with bad values and eight connection strings containing a password, none of which appeared in the output |
| 3 | A standalone, wrongly named or unreachable database stops the server at startup with a clear message | Yes | `server.test.js`: standalone, wrongly named, unreachable, and accepting but never answering |
| 4 | `/health/live` returns `200` without touching the database | Yes | `app.test.js` asserts that the database is not asked; `server.test.js` with the database stopped |
| 5 | `/health/ready` returns `200` when the replica set has a writable primary | Yes | `server.test.js`; also against the real ParkUp instance |
| 6 | When the database is lost, readiness returns `503 SERVICE_UNAVAILABLE` within three seconds, liveness stays `200`, and readiness recovers with the database | Yes | `server.test.js`: database stopped, no primary, and not answering. About two seconds each, then recovery |
| 7 | An unknown URL or unexpected error returns the standard error shape with a `requestId` and no internal detail | Yes | `app.test.js` |
| 8 | CORS allows the configured client address and no other | Yes | `app.test.js`; the page also works across origins in Chrome |
| 9 | The status page shows loading, ready, database unavailable and server unreachable correctly | Yes | `SystemStatus.test.tsx`; ready, database unavailable and server unreachable also seen in Chrome |
| 10 | Tests use their own database and refuse to run against ports 27017 or 27018, or the development database | Yes | `databaseGuard.test.js`. The guard allows only addresses that a test started. Tests that run the real entry point as a separate process are outside the guard; they are given explicit settings and no `.env` |

Format check, lint, type check, tests and build all pass. The major findings of the independent reviews are fixed.

## Author's code review (2026-12-16)

Done by the author with the `parkup-code-review` skill, not by an independent reviewer. The diff against `main` was read in full.

| Severity | Finding | Result |
|---|---|---|
| Major | When the database accepted connections but never answered, the failed server process stayed alive for about 30 seconds | Fixed in `d84acd5`, with a test that failed first |
| Minor | "Check again" was disabled while checking, which could take keyboard focus away | Fixed before commit `8df74e6` |

No blocker or major finding was open after this review; the independent review below later found one. Reservation consistency and authorization do not apply yet: no such code exists.

Checks at that point: 47 server tests and 21 client tests pass, as do the format check, lint, type check and build, and `npm audit` reports no known vulnerability. Breaking the code on purpose in eleven ways made the tests fail each time.

**Not checked:** other browsers, a screen reader, Linux or macOS, shutdown by Ctrl+C in a real terminal (only the stop function is tested, with no connection open), and a database with authentication or several members.

## Final verification (2026-12-16)

**Database outage and recovery,** on the real ParkUp instance, with the server running and one page open in Chrome throughout:

| Step | `/health/live` | `/health/ready` | Page |
|---|---|---|---|
| Normal | `200` | `200` | Everything is working |
| Instance on port 27018 shut down | `200` | `503 SERVICE_UNAVAILABLE`, at most 2.0 seconds | Database: Unavailable, without a reload |
| Instance started again | `200` | `200` | Everything is working, without a reload |

The server was not restarted and `rs.initiate()` was not run. The replica set returned to PRIMARY by itself with its data intact. The server on port 27017 was not affected. The shutdown command was sent by a script, not from Compass.

**Changes made:**

- `a37c4eb`: the Vite configuration imports with a file extension, which removes a warning about a future Vite default.
- `b46ad19`: the server listened on every network interface. The new `HOST` setting defaults to `127.0.0.1`. Connections through the machine's network addresses fail, and the page in Chrome still reaches the server.

**Checks:** format check, lint, type check and build pass. All 74 tests pass: 53 server and 21 client. That is the earlier 68 and six new ones for `HOST`.

## Independent review (2026-12-16)

Done by the `code-reviewer` agent on the whole branch at `b46ad19`, without the author's conclusions. **Verdict: changes required.** No blocker. All five are fixed, in `cd41f6f`, `407cc1e`, `960b9db` and `690b31f`.

| # | Severity | Finding | Reproduced |
|---|---|---|---|
| 1 | Major | `server/src/start.js`, `stop()`: a connection that has sent no request, or only part of one, stops the server from closing. After 10 seconds the process exits with code 1 without disconnecting from the database. This breaks the shutdown order in CODING_STANDARDS | Yes, by the reviewer; the cause also by the author |
| 2 | Minor | `server/src/middleware/requestLogger.js`: successful health checks are logged at `info`, not `debug` as intended, because Express shortens `req.url` inside a router | Yes, by both |
| 3 | Minor | Signal handling and the 10-second shutdown limit have no test, which hid finding 1 | By reading |
| 4 | Minor | `client/src/services/http.ts`: no test would fail if the request timeout were removed | By reading |
| 5 | Minor | `npm run preview` in `client/` uses port 4173, which CORS refuses | By reading |

A sixth, minor finding was that this log was out of date; it is corrected here. No defect was found in environment validation, CORS and security headers, error handling, or test isolation.

**Second review,** of those fixes, by the same agent: one major finding. During shutdown, a finished answer could close a connection that still had queued requests, losing the last answer. Fixed with a regression test that failed first. The reviewer has not looked at this last fix.

## Scope changes

The owner added the `HOST` setting during final verification.

## Discoveries

- mongodb-memory-server 12 runs MongoDB 8.3.2 as a replica set, with working transactions through Mongoose.
- Restarting a whole replica set through that library fails at random, because it also reconfigures the set. The test helper restarts only the server process. Found because one run in three failed, not by the first passing run. A stress run of 25 restarts then exposed a second race, when a restart follows a stop immediately; the helper now waits for the old process to close.
- MongoDB fail points work in the test server, which CT-14 will need.

## Lessons learned

- One passing run proves little for tests that involve processes and timing. Both races in the test database helper, and the startup hang, appeared only when runs were repeated or a failure was provoked on purpose.
- The author's own review missed the shutdown defect, because the only shutdown test had no connection open. An independent review found it.

## Carried over

Nothing from this iteration. Earlier open items are in [MEMORY.md](../MEMORY.md) and [KNOWN_ISSUES.md](../KNOWN_ISSUES.md).
