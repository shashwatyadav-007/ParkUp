---
paths:
  - "**/*.{test,spec}.{js,jsx}"
  - "**/{tests,e2e}/**"
---

# Tests

Strategy and required cases: `docs/TESTING_STRATEGY.md`.

- Never mock MongoDB or Mongoose for reservation writes.
- Race tests assert the invariant by querying the database, not just by counting responses.
- No `sleep`, no shared state, no dependence on order.
- See each new test fail for the right reason before trusting it.
- Never weaken, skip or delete a test to get a pass. Report it.
