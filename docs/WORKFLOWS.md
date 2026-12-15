# Workflows

**Purpose:** which steps, skills and agents to use for each kind of work, and where approval is needed. Where a skill holds the detailed procedure, this file gives only the sequence.

**Gate** means: stop and wait for the owner.

## 1. Feature development

1. `project-planning`: write the specification and acceptance criteria.
2. `architecture-review`, if it touches an ADR, a module boundary, concurrency or a contract.
3. **Gate:** the owner approves the plan and any ADR.
4. Update the API and database documents.
5. Build from the inside out: `database-design`, `backend-development`, `api-development`, `realtime-development`, `frontend-development`. Skip what does not apply.
6. `testing` throughout, not at the end.
7. `parkup-code-review`, then fix the findings.
8. `memory-maintenance`.

## 2. Debugging

Use `debugging`: reproduce, find the cause, write a failing test, fix, confirm. If a booking invariant was broken, treat it as Critical and check existing data for damage.

## 3. Code review

Use `parkup-code-review`, or the `code-reviewer` agent for an independent view. Add `security-audit` for authentication, authorization or input handling. Blocker and major findings are fixed before merging.

## 4. Testing

Use `testing`, or the `qa-engineer` agent for a gap analysis. Changes to reservation or slot-status writes must pass every [applicable concurrency test](TESTING_STRATEGY.md#when-each-test-is-mandatory) before merging; declaring a reservation feature complete needs the full mandatory set.

## 5. Security audit

Use `security-audit` before each release and after any authentication change. Record unresolved findings in KNOWN_ISSUES without publishing exploit detail. **Gate:** only the owner may accept a risk.

## 6. Database migration

1. Describe the change, affected documents and queries in the plan.
2. Choose expand and contract: add the new shape, support both, backfill, switch reads, and remove the old shape in a later release.
3. Write a script that is idempotent, batched, resumable and has a dry-run mode that reports counts.
4. For a new unique index, look for existing duplicates first.
5. Test on synthetic data of realistic size. Verify counts and invariants before and after.
6. **Gate:** the owner approves, and a backup is confirmed, before running it on shared data.
7. Run, verify, and update DATABASE_DESIGN.

## 7. Deployment

The owner starts this by typing `/deployment`. Claude cannot start it. **Gate:** production always needs explicit approval.

## 8. Release management

1. Confirm that every included feature meets the Definition of Done.
2. Run the full test suite and `security-audit`.
3. Choose the version: major for breaking changes, minor for features, patch for fixes.
4. Move the Unreleased changelog entries under the version and date.
5. **Gate:** the owner approves the release.
6. Tag `vX.Y.Z`, deploy, and watch the monitoring signals.
7. Record the outcome in the iteration log.

## 9. Project handover

1. `memory-maintenance`, so that MEMORY and KNOWN_ISSUES are accurate.
2. Commit or describe all unfinished work, including the exact next step.
3. Reading order for the newcomer: PROJECT_OVERVIEW, MEMORY, DECISIONS, ARCHITECTURE, BOOKING_RULES, ENGINEERING_RULES.
4. The newcomer sets up the project from the documents alone; every gap they hit is fixed in the documents.
5. Transfer access through the proper systems. Never put credentials in documents.

## 10. Documentation maintenance

1. Find the owning document in the [ownership table](../CLAUDE.md#document-ownership), and update only that one; link from elsewhere.
2. Update documents in the same change as the code.
3. Verify a claim against the code before writing it. Label plans PROPOSED.
4. At the end of each iteration, check links and remove what is no longer true.

## 11. Iteration cycle

Use `iteration-management` to open and close each iteration. **Gate:** the owner approves the scope at the start.
