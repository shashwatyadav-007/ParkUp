---
name: iteration-management
description: Open, track or close a ParkUp development iteration, with approved scope, exit criteria, an honest review and carry-over. Use when starting or ending an iteration or deciding what to build next.
---

# Iteration management

## Purpose

Work in small approved increments that each end with something verified.

## Preconditions

- `docs/MEMORY.md`, `docs/KNOWN_ISSUES.md` and the previous log in `docs/iterations/` have been read.
- To open an iteration, the previous one is closed.

## Opening

1. Propose one goal, stated as what a user or developer will be able to do.
2. Choose the fewest requirements that achieve it. Place Critical and High issues first.
3. List ADRs and policy values that must be approved. Work that depends on an unapproved one is not committed scope.
4. Set exit criteria that can be checked.
5. Create `docs/iterations/ITERATION_NN.md` from `docs/templates/ITERATION_LOG_TEMPLATE.md`, with status PROPOSED.
6. Wait for the owner's approval. Then set it to ACTIVE and update MEMORY.

## During

- Run each item through the workflow in `docs/WORKFLOWS.md` §1.
- New ideas go to the next iteration. A scope change needs approval and a line in the log.

## Closing

1. Check each exit criterion against evidence: met, not met, or partly met.
2. Record what was delivered, what was not and why, discoveries and lessons.
3. Carry unfinished items over explicitly.
4. Run `memory-maintenance`.
5. Set the log to CLOSED and propose the next goal.

## Constraints

- Never open an iteration without approval.
- Do not reword exit criteria at the end to make them pass.
- A closed log is not rewritten; corrections are added with a date.

## Verification

- Every delivered item maps to a requirement and to test evidence.
- MEMORY, the log and the changelog agree.

## Expected output

Opening: the proposed log and the approvals needed. Closing: results against exit criteria, carry-over, lessons and the proposed next goal.
