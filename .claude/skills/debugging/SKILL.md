---
name: debugging
description: Find and fix the root cause of a ParkUp defect by reproducing it, testing hypotheses and adding a regression test. Use for errors, failing or flaky tests, stale availability, duplicate bookings or any unexpected behaviour.
---

# Debugging

## Purpose

Fix the cause rather than the symptom, and make sure the defect cannot return unnoticed.

## Preconditions

- Expected and actual behaviour are stated. If not, find the rule in `docs/` that defines what is expected.
- `docs/KNOWN_ISSUES.md` has been checked.

## Workflow

1. Reproduce it with the smallest reliable case. Record the exact error, input and `requestId`.
2. If it is intermittent, suspect time, order or concurrency. Repeat it in a loop with simultaneous requests.
3. Locate the layer where data first becomes wrong: client, network, controller, service, database or socket.
4. Write one hypothesis and the observation that would disprove it. Test it. Change one thing at a time.
5. Check the usual ParkUp causes:
   - Double booking: a write path that bypasses the slot lock, a stale hold that was ignored rather than expired, or an operation missing `session`.
   - Stale availability: no refetch on reconnection, an event sent before commit, or the wrong room.
   - Time errors: local time stored as UTC, or `<=` where the interval is half-open.
   - Expired hold still blocking: a query that ignores `holdExpiresAt`.
   - `Transaction numbers are only allowed on a replica set`: a standalone database (KI-001).
6. Write a test that fails because of the cause.
7. Make the smallest fix that addresses the cause. Look for the same mistake elsewhere.
8. Remove temporary logging and run the full suite.

## Constraints

- No fix without an explained cause. Adding a delay, retry or null check to hide it is not a fix.
- If an invariant was broken, also query existing data for damage and report it. Do not repair shared data without approval.
- After three failed hypotheses, stop and summarise what is known.

## Verification

- The new test fails without the fix and passes with it.
- The original reproduction no longer fails. For races, repeat at least 20 times.

## Expected output

Symptom; root cause with evidence; fix; regression test; other places checked; data affected.
