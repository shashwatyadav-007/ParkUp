# Architecture Decisions

**Purpose:** the only place where an architecture or product decision is recorded and given a status. Other documents cite ADR numbers; they never grant approval themselves.

## Status vocabulary

| Status | Meaning | May code depend on it? |
|---|---|---|
| PENDING APPROVAL | Needs owner input; no recommendation is firm enough to adopt | No |
| PROPOSED | A recommendation exists and awaits the owner's yes/no | No |
| ACCEPTED | Approved by the owner, with date | Yes |
| REJECTED | Considered and declined | No |
| SUPERSEDED BY ADR-NNNN | Replaced; kept for history | No |

## Rules

1. Only the project owner moves an ADR to ACCEPTED or REJECTED. Claude may draft, never approve.
2. An ACCEPTED ADR's decision text is never edited. To change it, write a new ADR that supersedes it.
3. If code and an ACCEPTED ADR disagree, stop and report it. Do not adjust either one silently.
4. New ADRs follow [the template](templates/ADR_TEMPLATE.md), take the next number, and get a register row.

## Register

| ADR | Title | Status | Blocks |
|---|---|---|---|
| 0001 | Technology stack | ACCEPTED 2026-12-16; frontend language superseded by ADR-0013 | - |
| 0002 | Documentation-driven process with ADR governance | ACCEPTED 2026-12-16 | - |
| 0003 | Repository layout and layered monolith | ACCEPTED 2026-12-16 | - |
| 0004 | Booking model: time windows, including immediate | ACCEPTED 2026-12-16 | - |
| 0005 | Double-booking prevention: slot lock in a transaction | ACCEPTED 2026-12-16 | - |
| 0006 | How stale holds are swept | PROPOSED | Reservations |
| 0007 | JWT delivery, lifetime and revocation | PROPOSED | Authentication |
| 0008 | Roles and facility ownership | PROPOSED | Authorization |
| 0009 | Real-time delivery model | PROPOSED | Live availability |
| 0010 | Supporting libraries, installed in stages | ACCEPTED 2026-12-16 | - |
| 0011 | Payments in scope? | PENDING APPROVAL | Reservation states |
| 0012 | Hosting and environments | PENDING APPROVAL | Deployment |
| 0013 | TypeScript for the frontend | ACCEPTED 2026-12-16 | - |

The numeric booking policies (hold length, grace period and so on) also await approval. They are listed in [BOOKING_RULES.md §7](BOOKING_RULES.md#7-policy-parameters).

---

## ADR-0001: Technology stack

**Status:** ACCEPTED 2026-12-16 (stated in the project brief). The frontend language is SUPERSEDED BY ADR-0013; everything else stands.

**Decision:** JavaScript throughout. React + Vite + Tailwind CSS on the client; Node.js + Express on the server; MongoDB through Mongoose; Socket.IO for real-time updates; JWT for authentication.

**Consequences:** MongoDB has no range-exclusion constraint, so preventing overlapping bookings needs deliberate design (ADR-0005). Versions are not part of this decision; they are fixed when the project is scaffolded.

## ADR-0002: Documentation-driven process with ADR governance

**Status:** ACCEPTED 2026-12-16 (stated in the project brief)

**Decision:** Specifications precede implementation. Project state lives in `docs/`, decisions live here, and application development starts only after owner approval.

**Consequences:** Every behaviour change carries its documentation update in the same commit.

## ADR-0003: Repository layout and layered monolith

**Status:** ACCEPTED 2026-12-16 (approved by the owner)

**Context:** Two deployable parts share one repository and one small team.

**Options:**
- **A. `client/` and `server/` in one repository, server as one layered process.** Simple to run and change together.
- B. Separate repositories. Independent releases, but contract changes span two pull requests.
- C. Microservices. Booking consistency would become a distributed problem with no matching benefit.

**Decision:** A, with the layers described in [ARCHITECTURE.md](ARCHITECTURE.md), managed as npm workspaces: one root `package.json` and one lockfile, with `client` and `server` as the workspaces.

**Consequences:** There is no shared package. Socket event names and error codes are kept in one constants file per side, and [API_SPECIFICATION.md](API_SPECIFICATION.md) is the authority both must match. The path-scoped rules in `.claude/rules/` rely on these two directory names.

## ADR-0004: Booking model

**Status:** ACCEPTED 2026-12-16 (approved by the owner)

**Context:** "Real-time reservation" can mean claiming a slot now or reserving a future time window. This choice determines the schema and ADR-0005.

**Options:**
- **A. Time windows.** Each reservation has `startAt` and `endAt`; "book now" is a window starting now. Covers both uses; needs overlap prevention.
- B. Immediate only. A slot is free or taken. Simplest, but advance booking would later require a redesign.

**Decision:** A. Immediate bookings are time windows that start now, and use the same rules and code path as future ones.

**Consequences:** Overlap prevention is needed (ADR-0005). Policies for overstaying, and how a client asks to start "now" without its own clock being trusted, are still open in [BOOKING_RULES.md §6](BOOKING_RULES.md#6-edge-cases-to-settle-in-the-specification-of-each-feature).

## ADR-0005: Double-booking prevention mechanism

**Status:** ACCEPTED 2026-12-16 (approved by the owner with four amendments and the verification requirements below)

**Context:** Two requests can both see a slot as free and both insert. Wrapping the check and the insert in a transaction does **not** fix this: the inserts touch different documents, so MongoDB sees no write conflict (write skew).

**Options:**

| Option | How it works | Strength | Cost |
|---|---|---|---|
| **A. Slot lock in a transaction** | Inside one transaction, modify the slot document, then check for overlaps, then insert. Competing operations on that slot conflict and serialize | Any start and end time | Requires a replica set; every write path must take the lock; slowest of the four under contention |
| B. Time buckets with a unique index | One document per slot per interval, unique on `{ slotId, bucketStart }` | Enforced by the database even if application code is wrong | Times fixed to a grid; many documents; claims must be released on cancel or expiry |
| C. Reservations embedded in the slot | One atomic `findOneAndUpdate` whose filter excludes overlaps | No transaction or replica set needed | Growing array; history and per-driver queries are awkward |
| D. Partial unique index on `slotId` for blocking states | Unique while a reservation is live | Simplest | Cannot represent future windows |

**Decision:** A. One server function, called the slot lock here, is the only way to change a reservation's status or a slot's status.

**Amendments (part of the decision):**

1. **The lock always changes a value:** `$inc: { reservationVersion: 1 }`. A `$set` to the current value causes no conflict and gives no protection.
2. **Expired holds are retired inside the booking transaction.** Reserving first changes overlapping stale holds to `EXPIRED`. A late confirmation then has nothing to confirm, even if its clock is behind.
3. **Retries are bounded.** The whole transaction is retried on `TransientTransactionError`, and only the commit on `UnknownTransactionCommitResult`, within an explicit time limit. The Node.js driver's own limit is 120 seconds, which is too long for a request. Exhaustion returns `503 RETRY_LATER`. Database errors are never swallowed inside the callback.
4. **The idempotency key is checked before overlaps.** Otherwise a retry after a lost response would be refused because of its own reservation.

**Transaction ordering** for each operation is defined in [BOOKING_RULES.md §8](BOOKING_RULES.md#8-transaction-ordering) and is part of this decision.

**Required before any reservation feature is done:** the tests CT-1 to CT-20 in [TESTING_STRATEGY.md](TESTING_STRATEGY.md#required-concurrency-tests), run through the real Node.js driver and Mongoose.

**Evidence so far (2026-12-16):** the protocol was tried on a temporary single-node MongoDB 8.3.2 replica set with a throwaway Python client. This supports the design; it is **not** one of the required tests.

| Trial | Result |
|---|---|
| Check and insert in a transaction without the lock, 50 clients, 20 rounds | Double bookings in all 20 rounds |
| Slot lock, same load | None |
| Lock that writes an unchanged value | Double booking |
| Late confirmation without amendment 2 | Double booking |
| Late confirmation with amendment 2 | Refused |
| Mixed reserve, confirm, cancel, expire and deactivate; 40 clients, 30 rounds, skewed clocks | No overlap, and no blocking reservation on a deactivated slot |
| Injected failure before commit; retry limit reached; one key sent 20 times at once | Nothing left behind; no partial record; one record |

Not yet tried: the Node.js driver, Mongoose, failover between nodes, and a lost commit response.

**Consequences:** Every environment needs a replica set; see [DEPLOYMENT.md](DEPLOYMENT.md#replica-set-configuration). Local development uses a separate one-member replica set, `rs0`, on port 27018 ([KI-001](KNOWN_ISSUES.md), resolved). Callbacks can run more than once, so they contain no external side effects.

**Clarified 2026-12-16 (approved by the owner; the decision and amendments are unchanged):**

- *Required tests.* CT-6 depends on check-in, and CT-8 on a per-driver limit. Each becomes mandatory when that feature is built. The other 18 are mandatory before any reservation feature is complete. [TESTING_STRATEGY.md](TESTING_STRATEGY.md#when-each-test-is-mandatory) lists them.
- *Local database.* The consequences above first said that the local server was standalone. That was true when this ADR was accepted, and stopped being so later the same day.

## ADR-0006: How stale holds are swept

**Status:** PROPOSED

**Context:** ADR-0005 already makes expired holds safe: a booking retires any stale hold in its way. What remains is how a stale hold that nobody competes for becomes `EXPIRED`, so that viewers are told and records stay tidy. MongoDB TTL indexes delete documents, run about once a minute, and give no timing guarantee, so they cannot preserve history.

**Recommendation:** A periodic sweeper in the server process that finds stale holds and expires each one through the slot lock. Availability queries treat a hold past `holdExpiresAt` as free, so the display does not wait for the sweeper.

**Alternative:** Delayed jobs on a queue such as Redis: more precise timing, one more service to run.

**Corrected 2026-12-16:** an earlier draft said it was enough for queries to ignore expired holds. That allowed a late confirmation to double-book, and is now prevented by ADR-0005 amendment 2.

## ADR-0007: JWT delivery, lifetime and revocation

**Status:** PROPOSED

**Options:**
- **A. Short-lived access token in memory, plus a rotating refresh token in an `httpOnly`, `Secure`, `SameSite` cookie.** Refresh tokens are stored hashed and can be revoked.
- B. One longer-lived JWT in an `httpOnly` cookie. Simpler; needs CSRF protection on every mutation and has weak revocation.
- C. JWT in `localStorage`. Rejected by [SECURITY.md](SECURITY.md): any XSS can read it.

**Recommendation:** A, with a 15-minute access token and a 7-day refresh token.

**Consequences:** The cookie's `SameSite` setting depends on whether ADR-0012 puts client and API on the same site.

## ADR-0008: Roles and facility ownership

**Status:** PROPOSED (product decision)

**Recommendation:** Three roles. `DRIVER` books slots; `OPERATOR` manages only the facilities assigned to them; `ADMIN` manages users and all facilities. Self-registration creates drivers only.

**Alternative:** `DRIVER` and `ADMIN` only. Simpler if one organisation runs every facility.

## ADR-0009: Real-time delivery model

**Status:** PROPOSED

**Context:** By default Socket.IO delivers at most once, and events missed while disconnected are not resent.

**Recommendation:** State changes go through REST only. Sockets carry server-to-client notifications, scoped to one room per facility and one per user. Clients refetch over REST after every reconnection, so a lost event causes staleness, never an incorrect booking.

**Consequences:** Running more than one server process needs a Socket.IO adapter; not required at first.

## ADR-0010: Supporting libraries

**Status:** ACCEPTED 2026-12-16 (approved by the owner with staged installation and the two changes below)

**Decision:** Use the following, and install each one only when the work in its "Install when" column begins. Installing still needs the owner's go-ahead at that time.

| Need | Library | Install when |
|---|---|---|
| Lint and format | ESLint, Prettier | Scaffold |
| Input and environment validation | Zod | Scaffold (configuration) |
| Logging | Pino | Scaffold |
| Unit and integration tests | Vitest, Supertest | First server code |
| Test database | mongodb-memory-server | First test that uses the database |
| HTTP hardening | Helmet, cors, express-rate-limit | First HTTP endpoint; rate limiting with authentication |
| Component tests | React Testing Library | First component with behaviour |
| Routing | React Router | Second page |
| Server state | TanStack Query | First screen that loads data |
| End-to-end tests | Playwright | First complete user journey |

**Change 1: no `argon2` package.** Password hashing uses Argon2id from Node's built-in `crypto`.

- Verified 2026-12-16 on the development runtime, Node.js 24.19.0 (Windows x64, OpenSSL 3.5.7): `crypto.argon2` and `crypto.argon2Sync` both reproduce the Argon2id test vector in RFC 9106.
- `crypto.argon2` was added in Node.js 24.7.0, so `engines` must be at least `>=24.7.0 <25`.
- **Not verified:** the production runtime, which is undecided (ADR-0012). The same vector must pass there, and runs as an automated test. If it fails, return to this ADR; do not switch algorithm silently.
- Node returns only raw bytes. The salt and cost parameters must be stored with each hash, and comparison must use `crypto.timingSafeEqual`.

**Change 2: the test database is pinned.** mongodb-memory-server uses MongoDB **8.3.2**, the `wiredTiger` engine and a one-member replica set.

- Verified 2026-12-16: MongoDB 8.3.2 runs transactions in a one-member replica set, and its downloads exist for Windows x64 and Ubuntu 24.04 x64.
- **Not verified:** mongodb-memory-server itself starting that version. Confirm this when it is installed.
- When ADR-0012 fixes the production version, the pin changes to match it.

**Consequences:** Fewer packages to audit at each stage. Adding anything not listed here follows the dependency rules in [ENGINEERING_RULES.md](ENGINEERING_RULES.md#5-dependencies).

## ADR-0011: Payments in scope?

**Status:** PENDING APPROVAL

**Question:** Does the first release take payment, show a price only, or ignore price? Payment would add states between hold and confirmation, refunds, webhooks and further security duties.

**Working assumption for drafts:** no payment in the first release.

## ADR-0012: Hosting and environments

**Status:** PENDING APPROVAL

**Question:** Where do the client, API and database run, and is there a staging environment?

**Constraints:** the API host must support long-lived WebSocket connections; the database must be a replica set (ADR-0005); the runtime must support native Argon2id (ADR-0010); client and API on the same site simplifies ADR-0007.

## ADR-0013: TypeScript for the frontend

**Status:** ACCEPTED 2026-12-16 (approved by the owner). Supersedes only the frontend-language part of ADR-0001.

**Context:** ADR-0001 chose JavaScript for both parts. The client consumes a documented API whose responses, error codes and events must be handled exactly, and mistakes there are easy to make and late to surface.

**Options:**
- **A. TypeScript in `client/`, JavaScript in `server/`.** The compiler checks how the client uses API shapes; the server stays as decided. Two languages in one repository, and API types are written by hand.
- B. JavaScript in both, as in ADR-0001. One language, no type check.
- C. TypeScript in both. Shared types would be possible, but it changes the server's decided language and adds a server build step.

**Decision:** A. TypeScript is pinned to 6.0.x in `package.json` and the lockfile, in strict mode.

**Consequences:** Types describe what the API should return, not what it did return, so responses are still checked at the boundary. TypeScript 7 waits until the TypeScript ESLint tooling supports it: version 8.76 accepts only versions below 6.1 (npm registry, 2026-12-16).
