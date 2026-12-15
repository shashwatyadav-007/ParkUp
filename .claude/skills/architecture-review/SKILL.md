---
name: architecture-review
description: Evaluate a proposed ParkUp design or structural change against accepted ADRs, layer boundaries and booking invariants, and draft an ADR when a decision is needed. Use for new modules, cross-module changes, concurrency design, new infrastructure, or choosing between approaches.
---

# Architecture review

## Purpose

Catch structural and consistency problems while they are cheap, and make each significant decision explicit.

## Preconditions

- There is a concrete proposal, plan or diff.
- `docs/ARCHITECTURE.md`, `docs/DECISIONS.md` and `docs/BOOKING_RULES.md` have been read.

## Workflow

1. State the proposal in two sentences. If you cannot, ask for clarification.
2. Compare it with each relevant ACCEPTED ADR. A conflict needs a superseding ADR, not a workaround.
3. Check boundaries: does any layer do another's work, or any module reach into another's model?
4. Examine consistency. For each write, ask what happens if two run at once, if the process stops halfway, if the callback is retried, and if a second server process exists.
5. Examine failure: database unavailable, socket event lost, request repeated.
6. Ask what a simpler version would look like and what it would give up.
7. If a decision is needed, draft an ADR from `docs/templates/ADR_TEMPLATE.md` with at least two real options. Its status is PROPOSED.

## Constraints

- Never mark an ADR ACCEPTED, and never edit an accepted decision's text.
- Justify complexity by a current requirement, not possible future scale.
- Check library or database claims against current documentation, and cite it.

## Verification

- Each finding names the rule, ADR or invariant it concerns.
- Each consistency claim comes with an interleaving or a reason it cannot happen.

## Expected output

Verdict (sound, sound with changes, or not sound); findings by severity with a recommended fix; the draft ADR if needed; decisions for the owner.
