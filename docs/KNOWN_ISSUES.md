# Known Issues

**Purpose:** confirmed defects, risks and technical debt that are not yet resolved. Planned features belong in [MEMORY.md](MEMORY.md).

IDs are permanent. When an issue is resolved, move it to the second table with the date and how it was fixed.

**Severity:** Critical (data loss, double booking, security breach), High (core flow broken), Medium (workaround exists), Low (minor).

## Open

| ID | Severity | Issue | Effect | Next step |
|---|---|---|---|---|
| KI-001 | High | The local MongoDB 8.3 service is configured as a standalone server | Transactions fail, so ADR-0005 option A cannot be developed or tested against it | If ADR-0005 A is accepted, convert it to a single-node replica set, with owner approval |
| KI-002 | Low | `.gitignore` began as a Python template and still ignores any directory named `lib/`, `build/`, `dist/`, `var/`, `parts/` or `downloads/` | Source in a folder such as `client/src/lib/` would silently stay out of Git | Avoid those names, or have the owner approve replacing the template |

## Resolved

| ID | Resolved | Issue | Resolution |
|---|---|---|---|
| - | - | None yet | - |
