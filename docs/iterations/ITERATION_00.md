# Iteration 00: engineering environment

**Status:** CLOSED
**Opened:** 2026-12-16  **Closed:** 2026-12-16, by the owner
**Commit:** `24ee0b8` on `main` (approved decisions, infrastructure records and audit corrections), following `acf1fdd` (initial documentation and Claude Code setup)

This log is also the setup report.

## Goal

The owner can direct ParkUp's development from written specifications, with Claude Code configured to follow them.

## Scope

| Item | Result |
|---|---|
| 16 project documents in `docs/` | Delivered |
| `CLAUDE.md`, `AGENTS.md`, `.claude/settings.json` | Delivered |
| 6 path-scoped rules, 14 skills, 6 agents | Delivered |
| ADR and iteration log templates | Delivered |
| Node.js, Vite and Claude Code entries added to `.gitignore` | Delivered |
| Separate local MongoDB replica set for ParkUp (added to the scope by the owner) | Delivered |

**Excluded:** application code, package installation, project scaffold.

## Exit criteria

| Criterion | Met? | Evidence (2026-12-16) |
|---|---|---|
| All requested documents exist and state a purpose | Yes | Scripted check |
| Links, section references and IDs resolve | Yes | Scripted check, no errors |
| Skill and agent files are valid | Yes | Scripted check and `claude plugin validate` |
| Claude Code discovers the skills and agents | Yes | New session listed 14 of 14 skills and 6 of 6 agents |
| A new session respects the development gate | Yes | Asked directly; it declined to write application code |
| `.env` contents are blocked | Yes | Dummy file: the Read tool and `cat` were both denied |
| Only decisions the owner approved are ACCEPTED | Yes | ADR-0001 and 0002 from the brief; 0003, 0004, 0005 and 0010 by explicit approval |
| Owner has reviewed the environment | Yes | The owner approved the final review corrections, committed them as `24ee0b8` and closed the iteration |

## Infrastructure completed (2026-12-16)

| Task | Result |
|---|---|
| Separate MongoDB 8.3.2 instance on `127.0.0.1:27018` | Running with its own configuration, data and log |
| Replica set `rs0` | Initialized once; one member, PRIMARY |
| Transaction commit | Exactly one record remained |
| Transaction rollback | The record was visible inside the transaction and gone afterwards |
| Existing MongoDB on port 27017 | Untouched: same process, configuration checksum, databases and record counts |

These checks used a throwaway script. They are not any of the required tests in [TESTING_STRATEGY.md](../TESTING_STRATEGY.md#required-concurrency-tests).

## Decisions completed (2026-12-16)

| ADR | Outcome |
|---|---|
| 0003 | Approved, with npm workspaces |
| 0004 | Approved, including immediate bookings |
| 0005 | Approved as option A, with four amendments, a defined transaction order and required tests |
| 0010 | Approved with staged installation, native Argon2id and a pinned test database |

## Audit (2026-12-16)

A read-only audit of all documents, configuration and both MongoDB servers. The owner approved the corrections below.

| Finding | Result |
|---|---|
| 1. Confirm and cancel rules did not deal with a caller who does not own the reservation | Corrected in BOOKING_RULES §8, the API specification and the required tests |
| 2. ADR-0005 and the testing strategy disagreed on CT-6 and CT-8 | Clarified: deferred to their features; the other 18 stay mandatory |
| 3. Outdated statements about the local database | Corrected in ADR-0005 and DEPLOYMENT |
| 4. No requirement for project setup; health checks missing from the API | FR-SYS-1 and FR-SYS-2 added as PROPOSED; endpoints specified |
| 5 to 12. Gaps that need product or design decisions | Recorded as KI-003 to KI-010, not decided |
| Final review, A to E: merge and completion gates, CT-18 scope, slot authorization in the lock, and wording | Corrected in TESTING_STRATEGY, BOOKING_RULES §8 and the files that refer to them |

## Remaining tasks

Carried over when the iteration closed. None was an exit criterion. Their current state is tracked in [MEMORY.md](../MEMORY.md), not here.

| Task | Needed before | Owner | Status |
|---|---|---|---|
| Review the audit corrections and close this iteration | Iteration 1 | Project owner | Done 2026-12-16 |
| Approve FR-SYS-1, FR-SYS-2 and the plan for Iteration 1 | Project scaffold | Project owner | Open |
| Confirm the other PROPOSED requirements | The iteration that builds each one | Project owner | Open |
| Decide ADR-0007, ADR-0008 and KI-010 | Authentication | Project owner | Open |
| Settle KI-003 and KI-009 | Facilities and slots | Project owner | Open |
| Decide ADR-0006, ADR-0011, the policy values, the deactivation and overstay policies, and KI-004 to KI-008 | Reservations | Project owner | Open |
| Decide ADR-0009 | Live availability | Project owner | Open |
| Decide ADR-0012 | Any deployment | Project owner | Open |
| Check that Compass connects to port 27018 | Nothing depends on it | Project owner | Not verified |
| Check the documented shutdown, and that the replica set returns to PRIMARY after a restart | Reservations | Claude, with approval | Not verified |
| Check the connection string through the Node.js driver and Mongoose | Completion of the first code that uses the database | Claude | Not verified |
| Write and run CT-1 to CT-20, RT-1 and RT-2 | As set out in [TESTING_STRATEGY.md](../TESTING_STRATEGY.md#when-each-test-is-mandatory) | Claude | Not started |

## Limits of the safeguards

- Permission rules match command text. They catch ordinary mistakes, not every spelling: `git push origin main --force` is caught by the `git push` prompt, not the force-push block.
- `code-reviewer` has no edit tools, but it does have Bash for `git diff` and tests. Its read-only use of Bash is an instruction, not a technical barrier.
- The path-scoped rules assume `client/` and `server/` (ADR-0003). That layout is now approved, but they could not be exercised, because no such files exist yet.

## Discoveries

- The only local MongoDB was standalone, so transactions were unavailable. Resolved with a separate instance (KI-001).
- The original `.gitignore` was a Python template that did not ignore `node_modules/` or `.env.local`. Fixed, with one remaining trap (KI-002).
- Claude Code has a built-in `code-review` skill, so the project's version is named `parkup-code-review`.
- Trials on a temporary database showed that the first draft of the hold-expiry rule allowed a double booking. ADR-0005 amendment 2 fixes it; the trials are recorded there.
- Node.js 24 includes Argon2id, so one planned dependency was dropped.

## Carried over

Owner decisions: see the [ADR register](../DECISIONS.md#register), the [policy parameters](../BOOKING_RULES.md#7-policy-parameters), the [open issues](../KNOWN_ISSUES.md#open) and the PROPOSED [requirements](../REQUIREMENTS.md).
