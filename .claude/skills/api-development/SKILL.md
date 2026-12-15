---
name: api-development
description: Add or change a ParkUp REST endpoint, covering its contract, route, validation, authorization, controller, error codes and tests. Use whenever a request or response shape is created or altered.
---

# API development

## Purpose

Deliver endpoints that match their documented contract and refuse everything else.

## Preconditions

- The endpoint serves a requirement ID.
- Development is approved, and authentication and role ADRs are ACCEPTED if the endpoint is protected.

## Workflow

1. Write the contract in `docs/API_SPECIFICATION.md` first: method, path, access, parameters, body, success, and each error code.
2. Decide whether the change is compatible. If it is breaking, stop for approval.
3. Write integration tests from the contract, including the required negative tests in `docs/TESTING_STRATEGY.md`.
4. Write the validation schema. Reject unknown fields and bound every string, number, date range and list.
5. Add the route: authenticate, authorize role, validate, controller.
6. Keep the controller to three actions: read validated input, call one service, send the response.
7. Select response fields explicitly.
8. For creation that must not repeat, require `Idempotency-Key` and store it under a unique index.
9. Run the tests, then call the endpoint and compare the real response with the document.

## Constraints

- Identity, role and ownership come from the token and database, never from input.
- Reuse existing error codes; add one only if clients must behave differently.
- Another user's resource returns 404.
- List endpoints are always paginated.

## Verification

- Tests cover success, each documented error, and all required negative cases.
- The actual response matches the documented shape exactly.
- No internal field, stack trace or database message can be returned.

## Expected output

The updated contract; the implementation; a table of cases tested with results; a compatibility statement.
