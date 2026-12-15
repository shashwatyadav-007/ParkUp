# ParkUp

Real-time parking slot reservation. React + Vite + Tailwind CSS, Node.js + Express, MongoDB + Mongoose, Socket.IO, JWT. TypeScript in `client/`, JavaScript in `server/` (ADR-0013).

Current project state, loaded every session:

@docs/MEMORY.md

## Before any work

1. Check the stage above. **While it says development is not approved, do not write application code or scaffold the project.**
2. Read the documents that own the area you are touching (table below).
3. If the work depends on an ADR that is not ACCEPTED in `docs/DECISIONS.md`, stop and ask. Never treat PROPOSED as approved, and never mark an ADR ACCEPTED yourself.

## Principles

- **No slot is ever double-booked.** The database enforces this atomically; check-then-write is always wrong. `docs/BOOKING_RULES.md` §4 and §8 are mandatory for every reservation or slot-status write.
- Specification first, then code, in small verified steps.
- The simplest design that meets the requirement. No speculative abstraction.
- Do not change accepted architecture silently. Raise a superseding ADR.
- Report honestly: what ran, what failed, what was not checked.

## Standards in brief

- **Code:** follow `docs/CODING_STANDARDS.md`. Rules in `.claude/rules/` load automatically for matching files.
- **Security:** validate all input on the server; check role *and* resource ownership; no secrets in code, logs or `VITE_` variables. See `docs/SECURITY.md`.
- **Testing:** behaviour changes need tests; reservation and slot-status writes need the concurrency tests that `docs/TESTING_STRATEGY.md` requires before a merge and before completion. Run the tests before saying something works.
- **Process and Git:** follow `docs/ENGINEERING_RULES.md`. Commit, push, install packages or deploy only when the owner asks or approves.

## Document ownership

Each fact has one home. Update the owner in the same change; link from anywhere else.

| Document in `docs/` | Owns | Update when |
|---|---|---|
| PROJECT_OVERVIEW | Vision, users, glossary | Scope or terms change |
| REQUIREMENTS | Numbered requirements | A requirement is added, changed or withdrawn |
| DECISIONS | ADRs and their status | A decision is proposed or ruled on |
| ARCHITECTURE | Structure, layers, data flow | Structure changes |
| BOOKING_RULES | Reservation invariants, states, policies | Booking behaviour changes |
| DATABASE_DESIGN | Schema and index design | A model or index changes |
| API_SPECIFICATION | REST, error codes, socket events | A contract changes (before the code) |
| CODING_STANDARDS | How code is written | A convention changes |
| ENGINEERING_RULES | Gates, Done, Git, dependencies | Process changes |
| SECURITY | Required controls | A control or threat changes |
| TESTING_STRATEGY | Test levels, required tests, commands | Test approach changes |
| DEPLOYMENT | Environments, configuration | Config or infrastructure changes |
| WORKFLOWS | Order of skills, agents and gates | A workflow changes |
| MEMORY | Current state, verified knowledge, lessons | Every finished piece of work |
| KNOWN_ISSUES | Open defects and debt | An issue is found or fixed |
| CHANGELOG | User-visible changes | A notable change lands |

Templates are in `docs/templates/`; past iterations are in `docs/iterations/`.

## Memory

`docs/MEMORY.md` is the shared project memory, tracked in Git. Use the `memory-maintenance` skill at the end of a piece of work. Record only verified facts, with dates. Project facts go there, not only in Claude's private auto memory.

## Skills and agents

`docs/WORKFLOWS.md` gives the order for each kind of work. Start features with `project-planning` and bugs with `debugging`; finish with `parkup-code-review` and `memory-maintenance`.

Do ordinary work directly with skills. Use an agent from `.claude/agents/` when the owner asks for one, or when a workflow calls for an independent view, such as `code-reviewer` after a change to reservation writes. Agents begin without this conversation, so give them the goal, the files and the acceptance criteria.
