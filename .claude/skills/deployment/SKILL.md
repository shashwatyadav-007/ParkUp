---
name: deployment
description: Deploy ParkUp to a named environment with pre-flight checks, smoke tests and a rollback plan. Started only by the project owner.
argument-hint: "[environment] [version]"
disable-model-invocation: true
---

# Deployment

Target: $ARGUMENTS

## Purpose

Release a known version safely, confirm it works, and be able to go back.

## Preconditions

Stop if any of these is false:

- ADR-0012 is ACCEPTED, and the environment is described in `docs/DEPLOYMENT.md`.
- The environment and version were given above. If not, ask.
- The working tree is clean and the version is tagged or identified by commit.

## Workflow

1. Run lint, the full test suite, the production build and `npm audit`. Any failure stops the deployment.
2. Compare required configuration names with those set in the environment. Check names only, never values.
3. Confirm the database is a replica set, as ADR-0005 requires, and that native Argon2id passes RT-1 on the target runtime.
4. List pending migrations and index builds. Confirm each is compatible with the version now running, and that a backup exists.
5. Write the rollback plan: previous version, how to return to it, and what cannot be undone.
6. Show the owner steps 1 to 5 and wait for explicit approval.
7. Apply compatible database changes, then the server, then the client.
8. Smoke test: readiness check, sign in, load availability, reserve and cancel with a test account, and see a live update in a second browser.
9. Watch error rate, response time and conflicts for 15 minutes.
10. If a smoke test fails, or errors rise clearly, roll back first and investigate afterwards.

## Constraints

- Never deploy uncommitted code or skip a failed check.
- Never print secrets.
- Approval covers this version and environment only.

## Verification

- The running version matches the intended one.
- Smoke tests passed, and the query for overlapping blocking reservations returns zero.

## Expected output

Version and environment; pre-flight results; changes applied; smoke test results; rollback plan; updates made to CHANGELOG and MEMORY.
