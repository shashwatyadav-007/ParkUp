# ADR template

Copy the block below to the end of [DECISIONS.md](../DECISIONS.md), and add a row to its register. New ADRs always start as PROPOSED or PENDING APPROVAL.

```markdown
## ADR-NNNN: Short title naming the decision

**Status:** PROPOSED

**Context:** The problem, and the facts and constraints that shape it. Cite sources for technical claims.

**Options:**
- **A. Name.** How it works; main advantage; main cost.
- B. Name. As above. At least two options that could really be chosen.

**Recommendation:** Which option and why. Omit if there is none yet.

**Consequences:** What becomes easier, what becomes harder, and what must change.
```

When the owner decides, record the date and replace "Recommendation" with "Decision":

```markdown
**Status:** ACCEPTED YYYY-MM-DD (approved by the owner)
```

To replace an accepted ADR, write a new one stating which it supersedes. In the old one, change only the status line, to `SUPERSEDED BY ADR-NNNN`.
