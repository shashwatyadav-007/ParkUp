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

- Change reservation status or windows, and slot status, only through the slot-lock function, in the order given in `docs/BOOKING_RULES.md` §8. That includes confirm, cancel and expire.
- The lock is an `$inc`. A `$set` of the same value locks nothing.
- A new booking must mark overlapping stale holds `EXPIRED`, never just ignore them.
- Put the caller's permission in every reservation query made for a caller, including the read that explains a failed update. Missing and not permitted both give `NOT_FOUND`, before any lock is taken or data returned.
- When an operator changes a slot's status, read their facility permission inside the transaction and put the facility in the lock's own filter, next to the `$inc`. A check before the transaction is not enough.
- Never change state with `findById` then `save()`. Use a conditional update and handle "no match".
- Let database errors leave the transaction callback, and keep the retry time limit explicit.
- Pass `session` to every operation in a transaction. No `Promise.all` inside one.
- Emit nothing and call nothing external inside a transaction callback; it may run twice.
- Overlap is `startAt < otherEnd && endAt > otherStart`.
- Use the injected server clock, read after the lock.
- Run every applicable concurrency test before merging, and all mandatory ones before calling a feature complete, as defined in `docs/TESTING_STRATEGY.md`. Record model and index changes in `docs/DATABASE_DESIGN.md`.
