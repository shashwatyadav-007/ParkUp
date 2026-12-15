# Engineering Rules

**Purpose:** how work is done: gates, completion criteria, change control, dependencies and Git. Code style is in [CODING_STANDARDS.md](CODING_STANDARDS.md).

## 1. Non-negotiables

1. No application code before the owner approves starting development (see the stage in [MEMORY.md](MEMORY.md)).
2. No code that depends on an ADR which is not ACCEPTED.
3. No change to reservation or slot-status writes is merged unless every applicable concurrency test passes, and no reservation feature is called complete without the full mandatory set ([TESTING_STRATEGY.md](TESTING_STRATEGY.md#when-each-test-is-mandatory)).
4. No secret in the repository, logs or client bundle.
5. No claim that something works without having run it. Report failures and skipped checks plainly.
6. No unrelated changes in a commit. Record them as issues instead.

## 2. When to ask the owner

Ask before: accepting an ADR, changing a requirement or public contract, adding a production dependency, running a destructive data operation, deploying, or pushing to a shared branch.

Decide alone: naming, internal structure, test cases, and anything these documents already settle.

## 3. Definition of Ready

A feature may start when:

- It has requirement IDs and testable acceptance criteria.
- Its ADRs are ACCEPTED.
- API, event and schema changes are written down.
- Failure and concurrency cases are listed.

## 4. Definition of Done

- Acceptance criteria are met and demonstrated by tests.
- Lint and the full test suite pass.
- Authorization and validation are covered by negative tests.
- The code has been reviewed, with no open blocker or major finding.
- Documents named in the [ownership table](../CLAUDE.md#document-ownership) are updated in the same change.
- [MEMORY.md](MEMORY.md) and [CHANGELOG.md](CHANGELOG.md) are current.

## 5. Dependencies

Before adding a package, check that the platform or an existing dependency cannot do the job, that it is maintained, that its licence is acceptable, and that it has no open serious advisory. Commit lockfiles. Never mix package managers.

## 6. Git

- Branch from `main`: `feat/reservation-hold`, `fix/…`, `docs/…`, `chore/…`. `main` stays releasable.
- [Conventional Commits](https://www.conventionalcommits.org): `type(scope): imperative summary`, at most 72 characters.
  - Types: `feat`, `fix`, `docs`, `test`, `refactor`, `perf`, `chore`, `build`, `ci`.
  - Scopes: `client`, `server`, `reservations`, `auth`, `realtime`, `db`, `docs`.
- The body explains why and cites requirement or ADR IDs. Mark breaking changes with `!` and a `BREAKING CHANGE:` footer.
- One logical change per commit. Tests and documents travel with the code they cover.
- Never force-push `main` or rewrite shared history. Claude commits or pushes only when asked.

```
feat(reservations): reject overlapping windows atomically

Adds the slot lock and reserve operation and a 50-request race test.

Refs: FR-RES-2, ADR-0005
```

## 7. Precedence

When documents disagree, follow this order and report the conflict:

1. The owner's current instruction
2. ACCEPTED ADRs
3. Booking invariants and SECURITY.md
4. This file
5. Other documents in `docs/`
6. Rules, skills and agents in `.claude/`
