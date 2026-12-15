---
name: parkup-code-review
description: Review a ParkUp diff against this project's booking invariants, security controls, contracts and standards, and report findings by severity. Use before merging or when asked to review ParkUp changes. Complements the built-in code-review, which does not know these project rules.
---

# ParkUp code review

## Purpose

Find what would break bookings, expose data or violate the contract, before it is merged.

## Preconditions

- There is a diff and a stated intent, with requirement IDs if it is a feature.
- The documents owning the changed areas have been read.

## Workflow

1. Read the intent, then the whole diff. Open surrounding code where the diff alone is not enough.
2. Review in this order, since the early items matter most:
   1. **Reservation consistency.** Does every change to reservation or slot status go through the slot lock, in the order in `docs/BOOKING_RULES.md` §8? Are transitions conditional? Is `session` passed everywhere? Is anything emitted before commit?
   2. **Authorization.** Is there a role check and an ownership check? What happens with another user's ID?
   3. **Input.** Is everything validated? Could a request object reach a query?
   4. **Correctness.** Boundaries, time zones, empty results, unhandled rejections.
   5. **Contract.** Do response and event shapes match the specification?
   6. **Tests.** Would they fail if the code were wrong? Are refusals and races covered?
   7. **Structure and clarity.** Layer limits, duplication, naming.
   8. **Documentation.** Was the owning document updated?
3. For each suspicion, construct an input or interleaving that causes failure. If you cannot, drop it or call it a question.
4. Run the tests and lint if you can. Otherwise say they were not run.

## Constraints

- Report; do not edit, unless asked to fix.
- Do not report formatting that tools handle, or personal preference.
- Do not comment on unchanged code unless the change makes it wrong.

## Severity

- **Blocker:** breaks an invariant, exposes data, or loses data.
- **Major:** wrong behaviour, missing required test, or contract violation.
- **Minor:** maintainability with a concrete cost.

## Verification

- Each finding has a file and line, a failure scenario and a suggested fix.
- "No findings" is stated plainly, along with what was examined.

## Expected output

Verdict (approve, or changes required); findings from most to least severe; checks run with results; areas not reviewed.
