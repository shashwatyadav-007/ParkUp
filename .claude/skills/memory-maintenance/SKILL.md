---
name: memory-maintenance
description: Update ParkUp's project memory, known issues, changelog and owning documents after work is finished or something important is learned. Use at the end of a feature, fix or session, or when documents seem out of date.
---

# Memory maintenance

## Purpose

Leave the repository so that the next session can continue correctly without this conversation.

## Preconditions

- The real outcome is known: what was finished, what was verified, what was not.

## Workflow

1. Compare `git status`, `git diff` and recent commits with what `docs/MEMORY.md` says.
2. Put each piece of information in one place:

   | Information | Place |
   |---|---|
   | Stage, progress, next priorities | MEMORY |
   | Verified technical fact that is not obvious from code | MEMORY, Technical knowledge |
   | Mistake worth avoiding | MEMORY, Lessons learned |
   | Unfixed defect, risk or debt | KNOWN_ISSUES |
   | A choice between alternatives | DECISIONS, as PROPOSED |
   | Change visible to users or operators | CHANGELOG |
   | Changed contract, schema, rule or control | Its owning document |

3. A feature moves to Completed only if it meets the Definition of Done. Otherwise it stays In progress, with what is missing.
4. Correct or delete entries that are no longer true.
5. Set "Last updated". If MEMORY exceeds 100 lines, move old detail to the current iteration log.

## Constraints

- Record facts, not intentions or guesses. Give the date and how each was verified.
- Never change an ADR's status.
- No secrets, personal data or pasted conversation.
- Do not repeat what the code or Git history already shows.

## Verification

- Every Completed entry has tests that were run.
- Links resolve, and no statement in MEMORY contradicts DECISIONS or KNOWN_ISSUES.

## Expected output

A short list of documents changed and why, and the single most useful next step.
