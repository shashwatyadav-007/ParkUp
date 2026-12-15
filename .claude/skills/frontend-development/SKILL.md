---
name: frontend-development
description: Build or change ParkUp React and Tailwind UI, including pages, components, hooks, forms and live availability views. Use for any work under client/.
---

# Frontend development

## Purpose

Build UI that is truthful about availability, accessible, and consistent with the API contract.

## Preconditions

- Development is approved in `docs/MEMORY.md`, and the feature has acceptance criteria.
- The endpoints and events it needs are in `docs/API_SPECIFICATION.md`.
- `docs/CODING_STANDARDS.md` §1 and §2 have been read.

## Workflow

1. List the screen's states: loading, error, empty, ready, plus each expected error code.
2. Find existing components and hooks to reuse.
3. Write the API call in the feature's API file and wrap it in a hook.
4. Build presentational components from props, using semantic HTML first.
5. Connect the hook and handle every state from step 1.
6. For live data, subscribe in the hook, update or invalidate the cache on an event, refetch on `connect`, and unsubscribe on cleanup.
7. For reserving: generate one idempotency key per attempt and keep it across retries. Disable the button while pending. On `SLOT_UNAVAILABLE`, refresh availability and say that the slot was just taken. Count down a hold from the server's `holdExpiresAt`.
8. Write component tests by role and visible text.
9. Run the app and go through the flow with a keyboard and at 360 px.

## Constraints

- Never show a slot as booked before the server confirms it.
- Never calculate availability or authorization in the client as the final word.
- Show times in the facility's time zone and send UTC.
- No new UI library without approval.

## Verification

- Lint, component tests and the production build pass.
- Each state was seen on screen or is covered by a test.
- With two browser windows open, a booking in one updates the other.

## Expected output

The change; which states and error codes are handled; what was tested and how; anything not checked.
