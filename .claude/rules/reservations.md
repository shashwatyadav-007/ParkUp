---
paths:
  - "server/**/reservations/**"
  - "server/**/slots/**"
  - "server/**/jobs/**"
  - "server/**/*reservation*"
  - "server/**/*.model.js"
  - "server/**/migrations/**"
---

# Reservation and data consistency

This is the highest-risk code in ParkUp. Read `docs/BOOKING_RULES.md` (all) and ADR-0005 in `docs/DECISIONS.md` before editing. If ADR-0005 is not ACCEPTED, stop.

- Never check availability and then write without the accepted guard, even in a transaction.
- Never change state with `findById` then `save()`. Use a conditional update and handle "no match".
- Pass `session` to every operation in a transaction. No `Promise.all` inside one.
- Emit nothing and call nothing external inside a transaction callback; it may run twice.
- Overlap is `startAt < otherEnd && endAt > otherStart`. An expired hold does not block.
- Use the injected server clock.
- Run every concurrency test in `docs/TESTING_STRATEGY.md`. Record model and index changes in `docs/DATABASE_DESIGN.md`.
