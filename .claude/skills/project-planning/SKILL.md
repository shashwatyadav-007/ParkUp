---
name: project-planning
description: Turn a ParkUp feature or change request into an approved specification with requirement IDs, acceptance criteria, contract changes and ordered tasks. Use before implementing any feature, or when asked to plan, scope or break down work.
---

# Project planning

## Purpose

Settle what will be built, and how it will be proven, before any code exists.

## Preconditions

- The request is understood well enough to say who benefits and how.
- `docs/MEMORY.md`, `docs/REQUIREMENTS.md` and `docs/DECISIONS.md` have been read.

## Workflow

1. Match the request to requirement IDs. If none fits, draft one marked PROPOSED.
2. List the ADRs and policy parameters it depends on. Any that is not ACCEPTED goes at the top of the plan as a blocker.
3. Write acceptance criteria as Given / When / Then. Include failures: invalid input, wrong role, another user's resource, and losing a race.
4. Describe changes to endpoints, events, collections and indexes. Say "none" where there are none.
5. If reservations are touched, name the invariants (INV) at risk and the concurrency tests (CT) required.
6. Split the work into tasks that each leave the system working and can be tested alone. Order them database, service, API, real-time, client.
7. List what is deliberately excluded, plus the risks.
8. Present the plan and wait for approval.

## Constraints

- No code. No approval of your own assumptions.
- Ask only questions whose answers change the plan; state a default for the rest.
- Do not create a separate plan file unless the owner wants one. Approved scope goes in the iteration log.

## Verification

- Every criterion can be checked by a test.
- Every task maps to a requirement ID.
- The Definition of Ready in `docs/ENGINEERING_RULES.md` §3 is met, or the gaps are listed.

## Expected output

Goal; blockers; requirements; acceptance criteria; contract and data changes; ordered tasks; exclusions; risks; questions for the owner.
