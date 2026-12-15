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
| 0001 | Technology stack | ACCEPTED 2026-12-16 | - |
| 0002 | Documentation-driven process with ADR governance | ACCEPTED 2026-12-16 | - |
| 0003 | Repository layout and layered monolith | PROPOSED | All code |
| 0004 | Booking model: scheduled windows or immediate only | PROPOSED | Reservations |
| 0005 | Double-booking prevention mechanism | PROPOSED | Reservations |
| 0006 | Hold and expiry mechanism | PROPOSED | Reservations |
| 0007 | JWT delivery, lifetime and revocation | PROPOSED | Authentication |
| 0008 | Roles and facility ownership | PROPOSED | Authorization |
| 0009 | Real-time delivery model | PROPOSED | Live availability |
| 0010 | Supporting libraries | PROPOSED | Project scaffold |
| 0011 | Payments in scope? | PENDING APPROVAL | Reservation states |
| 0012 | Hosting and environments | PENDING APPROVAL | Deployment |

The numeric booking policies (hold length, grace period and so on) also await approval. They are listed in [BOOKING_RULES.md §7](BOOKING_RULES.md#7-policy-parameters).

---

## ADR-0001: Technology stack

**Status:** ACCEPTED 2026-12-16 (stated in the project brief)

**Decision:** JavaScript throughout. React + Vite + Tailwind CSS on the client; Node.js + Express on the server; MongoDB through Mongoose; Socket.IO for real-time updates; JWT for authentication.

**Consequences:** MongoDB has no range-exclusion constraint, so preventing overlapping bookings needs deliberate design (ADR-0005). Versions are not part of this decision; they are fixed when the project is scaffolded.

## ADR-0002: Documentation-driven process with ADR governance

**Status:** ACCEPTED 2026-12-16 (stated in the project brief)

**Decision:** Specifications precede implementation. Project state lives in `docs/`, decisions live here, and application development starts only after owner approval.

**Consequences:** Every behaviour change carries its documentation update in the same commit.

## ADR-0003: Repository layout and layered monolith

**Status:** PROPOSED

**Context:** Two deployable parts share one repository and one small team.

**Options:**
- **A. `client/` and `server/` in one repository, server as one layered process.** Simple to run and change together.
- B. Separate repositories. Independent releases, but contract changes span two pull requests.
- C. Microservices. Booking consistency would become a distributed problem with no matching benefit.

**Recommendation:** A, with the layers described in [ARCHITECTURE.md](ARCHITECTURE.md).

**Consequences:** The path-scoped rules in `.claude/rules/` assume these two directory names and must be updated if another layout is chosen.

## ADR-0004: Booking model

**Status:** PROPOSED (product decision)

**Context:** "Real-time reservation" can mean claiming a slot now or reserving a future time window. This choice determines the schema and ADR-0005.

**Options:**
- **A. Time windows.** Each reservation has `startAt` and `endAt`; "book now" is a window starting now. Covers both uses; needs overlap prevention.
- B. Immediate only. A slot is free or taken. Simplest, but advance booking would later require a redesign.

**Recommendation:** A.

## ADR-0005: Double-booking prevention mechanism

**Status:** PROPOSED (depends on ADR-0004)

**Context:** Two requests can both see a slot as free and both insert. Wrapping the check and the insert in a transaction does **not** fix this: the inserts touch different documents, so MongoDB sees no write conflict (write skew).

**Options:**

| Option | How it works | Strength | Cost |
|---|---|---|---|
| **A. Slot guard in a transaction** | Inside one transaction, first modify the slot document (`$inc: { reservationVersion: 1 }`), then check for overlaps, then insert. Competing bookings for that slot conflict on the slot document and serialize | Any start and end time | Requires a replica set; every write path must take the guard |
| B. Time buckets with a unique index | One document per slot per interval, unique on `{ slotId, bucketStart }` | Enforced by the database even if application code is wrong | Times fixed to a grid; many documents; multi-bucket bookings still need a transaction |
| C. Reservations embedded in the slot | One atomic `findOneAndUpdate` whose filter excludes overlaps | No transaction or replica set needed | Growing array; history and per-driver queries are awkward |
| D. Partial unique index on `slotId` for blocking states | Unique while a reservation is live | Simplest and strongest | Works only with ADR-0004 option B |

**Recommendation:** A, if ADR-0004 option A is accepted. D if ADR-0004 option B is accepted.

**Consequences of A:** Development, test and production databases must all be replica sets. The current local MongoDB is standalone ([KI-001](KNOWN_ISSUES.md)). Transaction callbacks can be retried, so they must contain no external side effects.

## ADR-0006: Hold and expiry mechanism

**Status:** PROPOSED

**Context:** A held slot must free itself if the driver does not confirm. MongoDB TTL indexes delete documents, run about once a minute, and give no timing guarantee, so they can neither drive correctness nor preserve history.

**Recommendation:** Store `holdExpiresAt`. Every availability and overlap query treats a hold past that time as non-blocking, so correctness never depends on a job. A periodic sweeper then moves stale holds to `EXPIRED` and publishes the change.

**Alternative:** Delayed jobs on a queue such as Redis: more precise timing, one more service to run.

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

**Status:** PROPOSED (approve as a set or strike individual items)

| Need | Proposed | Why |
|---|---|---|
| Input validation | Zod | One schema style for body, params, query and environment |
| Logging | Pino | Structured JSON with redaction |
| HTTP hardening | Helmet, cors, express-rate-limit | Standard Express middleware |
| Password hashing | argon2 (or bcrypt) | Slow, salted hashing |
| Routing / server state (client) | React Router, TanStack Query | Caching and refetch suit live availability |
| Unit and integration tests | Vitest, Supertest, React Testing Library | Vitest shares Vite's configuration |
| Test database | mongodb-memory-server in replica-set mode | Real transactions in tests |
| End-to-end tests | Playwright | Can drive two users at once |
| Lint and format | ESLint, Prettier | - |

## ADR-0011: Payments in scope?

**Status:** PENDING APPROVAL

**Question:** Does the first release take payment, show a price only, or ignore price? Payment would add states between hold and confirmation, refunds, webhooks and further security duties.

**Working assumption for drafts:** no payment in the first release.

## ADR-0012: Hosting and environments

**Status:** PENDING APPROVAL

**Question:** Where do the client, API and database run, and is there a staging environment?

**Constraints:** the API host must support long-lived WebSocket connections; the database must be a replica set if ADR-0005 option A is accepted; client and API on the same site simplifies ADR-0007.
