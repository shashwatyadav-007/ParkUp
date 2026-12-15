---
name: backend-development
description: Implement ParkUp server business logic in services, middleware, jobs and configuration, including reservation writes and state transitions. Use for server/ work beyond the endpoint contract itself.
---

# Backend development

## Purpose

Implement business rules in services that stay correct under concurrency and failure.

## Preconditions

- Development is approved, and the ADRs involved are ACCEPTED.
- The contract and schema for the feature are documented.
- For reservations, `docs/BOOKING_RULES.md` has been read in full.

## Workflow

1. Write the service function's signature: plain arguments, return value, and each `AppError` it can throw.
2. Write its unit and integration tests first, including refusals.
3. Implement in this order: load what is needed, check ownership, apply the policy, write, return plain data.
4. Choose the write deliberately:
   - One document: a single atomic update whose filter includes the expected state.
   - Several documents that must agree: a transaction, with `session` passed to every call.
   - Any change to a reservation's status or window, or a slot's status: only the slot-lock function from ADR-0005, in the order given in `docs/BOOKING_RULES.md` §8.
5. Check the result of every conditional update. "Nothing matched" means a conflict or not found, never success.
6. Publish events after the write has committed, outside the transaction callback.
7. Add logs with `requestId` and the relevant IDs.
8. For jobs, make each run safe to repeat and safe to run in two processes at once.

## Constraints

- Services never touch `req`, `res` or a socket.
- No in-memory locks or state for correctness.
- Policy values come from configuration; time comes from the injected clock.

## Verification

- Unit and integration tests pass against a real replica-set database.
- If reservation or slot-status writes changed, every applicable CT test in `docs/TESTING_STRATEGY.md` passes, and all mandatory ones before the feature is called complete. Also, you have seen the race test fail without the slot lock.
- No open handles or unhandled rejections remain after the tests.

## Expected output

The change; rules implemented with requirement IDs; how concurrency is handled; test results.
