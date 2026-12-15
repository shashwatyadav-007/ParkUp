# Testing Strategy

**Purpose:** what must be tested, at which level, and the bar for passing.

**Status:** Required coverage is an engineering standard. Tools are PROPOSED (ADR-0010). No tests exist yet.

## Levels

| Level | Covers | Uses |
|---|---|---|
| Unit | Pure logic: overlap, policies, transition rules, formatting | No database or network |
| Integration | Endpoint to database: validation, authorization, persistence, error shape | Real MongoDB in replica-set mode |
| Socket | Handshake, room access, events after commit | Real server and client |
| Component | What users see and do, including all four view states | Mocked network boundary |
| End-to-end | The few journeys that must never break | Full system |

Put most tests at unit and integration level. **Never mock MongoDB or Mongoose when testing reservation writes:** a mock cannot reproduce a race.

## Required concurrency tests

These protect [INV-1](BOOKING_RULES.md#1-invariants) and block any merge that touches reservation writes.

| ID | Scenario | Expected |
|---|---|---|
| CT-1 | 50 simultaneous requests from different drivers, same slot and window | One `201`, 49 `409`, one blocking record |
| CT-2 | Simultaneous requests with partly overlapping windows | No two blocking records overlap |
| CT-3 | Adjacent windows, 09:00-10:00 and 10:00-11:00 | Both succeed |
| CT-4 | Same driver and idempotency key, sent at once | One record, same reservation returned |
| CT-5 | Confirm racing with expiry | One outcome; state is consistent |
| CT-6 | Cancel racing with check-in | One succeeds; the other gets `409` |
| CT-7 | Reserve racing with taking the slot out of service | Never both |
| CT-8 | One driver exceeding their limit across different slots | Limit holds |

How to write them:

- Start requests together with `Promise.all`, against the service or HTTP layer.
- Afterwards, query the database and assert the invariant directly. Counting responses is not enough.
- Repeat each scenario at least 20 times.
- Confirm the test can fail: temporarily remove the guard and watch it go red.

## Required negative tests

Each protected endpoint: no token, expired token, wrong role, another user's resource, invalid body, unknown field, and an operator-injection attempt.

## Practices

- Tests are independent, run in any order, and create their own data.
- Control time with an injected clock. Do not use `sleep`; wait for a condition.
- A bug fix starts with a test that fails because of the bug.
- A flaky test is a defect: fix it or record it. Never just rerun it until it passes.
- Never weaken an assertion to make a test pass.

## Bar

PROPOSED: 80% line coverage on the server overall, and 100% branch coverage for reservation and authorization services. Coverage shows what was not tested; it does not prove quality.

## Commands

To be recorded here when the project is scaffolded. None exist yet.
