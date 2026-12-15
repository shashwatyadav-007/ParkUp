---
name: security-audit
description: Audit ParkUp against its required security controls, covering authentication, authorization, injection, Socket.IO access, booking abuse, secrets and dependencies. Use before a release and after changes to authentication, access control or input handling.
---

# Security audit

## Purpose

Check that each control in `docs/SECURITY.md` is really in place, and find ways around it.

## Preconditions

- The scope is stated: a diff, a module, or the whole system.
- Testing is done only against local or test environments belonging to this project.

## Workflow

1. List every entry point in scope: routes, socket events, jobs. For each, note identity, role, ownership check and validation. An empty cell is a finding.
2. Authentication: algorithm pinned, expiry enforced, refresh rotation and reuse detection, revocation, equal responses for unknown users, rate limits.
3. Authorization: as user A, try user B's reservation on every route. As an operator, try another facility. Try sending `role`, `status` and `driverId`.
4. Injection: send objects such as `{ "$ne": null }` where a string is expected, in body and query string.
5. Real-time: connect without a token, join another user's room, stay connected after revocation, and look for driver identity in facility events.
6. Booking abuse: exceed the hold limit using parallel requests, use past or very long windows, and alter the client clock.
7. Browser: CORS and socket origins, cookie flags, CSRF, content policy, unsafe HTML.
8. Secrets: search the current tree and Git history for keys and connection strings, and inspect the client bundle.
9. Dependencies: run `npm audit`, and judge whether each advisory is reachable.

## Constraints

- Do not read real `.env` files or print secret values. Report the location only.
- Prove a finding with the least harmful demonstration.
- Do not fix during the audit unless asked.

## Verification

- Each control is marked met, not met, or not checked, with evidence.
- Each finding was reproduced, or is labelled as unconfirmed.

## Expected output

Control checklist; findings with severity, evidence, impact and fix; items not checked; a statement on whether the release gate is met.
