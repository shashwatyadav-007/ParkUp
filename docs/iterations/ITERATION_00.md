# Iteration 00: engineering environment

**Status:** ACTIVE, awaiting owner review before closing
**Opened:** 2026-12-16  **Closed:** -

This log is also the setup report.

## Goal

The owner can direct ParkUp's development from written specifications, with Claude Code configured to follow them.

## Scope

| Item | Result |
|---|---|
| 16 project documents in `docs/` | Delivered |
| `CLAUDE.md`, `AGENTS.md`, `.claude/settings.json` | Delivered |
| 6 path-scoped rules, 14 skills, 6 agents | Delivered |
| ADR and iteration log templates | Delivered |
| Node.js, Vite and Claude Code entries added to `.gitignore` | Delivered |

**Excluded:** application code, package installation, project scaffold.

## Exit criteria

| Criterion | Met? | Evidence (2026-12-16) |
|---|---|---|
| All requested documents exist and state a purpose | Yes | Scripted check |
| Links, section references and IDs resolve | Yes | Scripted check, no errors |
| Skill and agent files are valid | Yes | Scripted check and `claude plugin validate` |
| Claude Code discovers the skills and agents | Yes | New session listed 14 of 14 skills and 6 of 6 agents |
| A new session respects the development gate | Yes | Asked directly; it declined to write application code |
| `.env` contents are blocked | Yes | Dummy file: the Read tool and `cat` were both denied |
| Only decisions from the brief are ACCEPTED | Yes | ADR-0001 and ADR-0002 only |
| Owner has reviewed the environment | No | Pending |

## Limits of the safeguards

- Permission rules match command text. They catch ordinary mistakes, not every spelling: `git push origin main --force` is caught by the `git push` prompt, not the force-push block.
- `code-reviewer` has no edit tools, but it does have Bash for `git diff` and tests. Its read-only use of Bash is an instruction, not a technical barrier.
- The path-scoped rules assume `client/` and `server/` (ADR-0003). They could not be exercised, because no such files exist yet.

## Discoveries

- The local MongoDB is standalone, so transactions are unavailable (KI-001).
- The original `.gitignore` was a Python template that did not ignore `node_modules/` or `.env.local`. Fixed, with one remaining trap (KI-002).
- Claude Code has a built-in `code-review` skill, so the project's version is named `parkup-code-review`.

## Carried over

Owner decisions: see the [ADR register](../DECISIONS.md#register), the [policy parameters](../BOOKING_RULES.md#7-policy-parameters) and the PROPOSED [requirements](../REQUIREMENTS.md).
