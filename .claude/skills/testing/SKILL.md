---
name: testing
description: Plan, write and run ParkUp tests at unit, integration, socket, component and end-to-end level, including booking concurrency tests. Use when adding tests, checking coverage of a change, or proving a race condition is prevented.
---

# Testing

## Purpose

Produce evidence that the required behaviour works and that forbidden behaviour is refused.

## Preconditions

- Acceptance criteria or a documented rule define the expected result.
- `docs/TESTING_STRATEGY.md` has been read. Install a test tool only when its stage in ADR-0010 is reached and the owner has agreed.

## Workflow

1. Make a table with one row per acceptance criterion, error code and invariant: case, level, expected result.
2. Choose the lowest level that can truly prove each case. Races need the real database.
3. Add boundaries: adjacent windows, exact expiry instant, minimum and maximum duration, daylight-saving change.
4. Add the required negative tests for each protected endpoint.
5. For reservation and slot-status writes, implement every CT scenario that `docs/TESTING_STRATEGY.md` makes applicable, and extend CT-18 for each operation added:
   1. Create one slot and N drivers.
   2. Build all requests, then start them together with `Promise.all`.
   3. Count the responses by status.
   4. Query the slot's blocking reservations and check every pair for overlap.
   5. Repeat at least 20 times.
6. See each test fail first. For a race test, remove the slot lock temporarily, confirm it fails, then restore it.
7. Run the focused tests, then the full suite.

## Constraints

- No mocks for MongoDB or Mongoose in reservation-write tests.
- No `sleep`; control the clock or wait for a condition.
- Expected values come from the documents, not from what the code currently returns.
- If a test exposes a defect, report it. Do not adjust the test to fit.

## Verification

- The full suite passes in random order.
- Temporary changes used to prove a failure have been reverted; check with `git diff`.

## Expected output

The case table with results; commands run and their real output summary; coverage gaps; defects found.
