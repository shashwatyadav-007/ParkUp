# Known Issues

**Purpose:** confirmed defects, risks and technical debt that are not yet resolved. Planned features belong in [MEMORY.md](MEMORY.md).

IDs are permanent. When an issue is resolved, move it to the second table with the date and how it was fixed.

**Severity:** Critical (data loss, double booking, security breach), High (core flow broken), Medium (workaround exists), Low (minor).

**Needed before:** the feature that cannot be specified or finished until the issue is settled.

## Open

| ID | Severity | Needed before | Issue | Effect | Next step |
|---|---|---|---|---|---|
| KI-002 | Low | - | `.gitignore` began as a Python template and still ignores any directory named `lib/`, `build/`, `dist/`, `var/`, `parts/` or `downloads/` | Source in a folder such as `client/src/lib/` would silently stay out of Git | Avoid those names, or have the owner approve replacing the template |
| KI-003 | Medium | Facilities | No requirement or endpoint covers creating facilities, assigning operators or managing users, although PROJECT_OVERVIEW and ADR-0008 describe them | Operators and administrators could not do what the overview promises | Owner decides which of these the first release needs |
| KI-004 | Low | Reservations | Operators may cancel reservations in BOOKING_RULES and the API, but FR-RES-4 covers drivers only | Behaviour without an approved requirement | Owner approves a requirement, or the permission is removed |
| KI-005 | Medium | Reservations | Immediate booking is approved (FR-RES-7), but the API requires `startAt` and no way to ask for "now" is agreed. It must also fit the suggested 15-minute steps | Immediate booking cannot be specified or built | Owner decides the request format when reservations are planned |
| KI-006 | Medium | Reservations | The suggested driver cancellation cutoff is "until `startAt`", which an immediate booking has already reached | A driver could never cancel an immediate booking, or even its hold | Owner decides the cutoff for immediate bookings |
| KI-007 | Medium | Reservations | Nothing ends a confirmed reservation once its window has passed unless check-in, check-out or no-show exists, and deactivating a slot is refused while any confirmed reservation is stored | A slot with one old confirmed booking could never be deactivated | Owner decides how past reservations end, or whether deactivation ignores them |
| KI-008 | Medium | Reservations | SECURITY requires a limit on active reservations per driver, but the limit is only a suggestion in BOOKING_RULES | Holds could be used to block a facility | Owner approves the limit. It must exist, with CT-8 passing, before any public release |
| KI-009 | Low | Slots | Taking a slot out of service uses `PATCH /slots/:id` with a status, but the standards use action URLs for state changes and reject `status` in requests | The endpoint cannot follow both rules | Choose one form when slots are specified |
| KI-010 | Low | Authentication | No JWT library is named in ADR-0010 | Authentication cannot be installed | Owner approves a library, together with ADR-0007 |

## Resolved

| ID | Resolved | Issue | Resolution |
|---|---|---|---|
| KI-001 | 2026-12-16 | The only local MongoDB was a standalone server, so transactions (ADR-0005) could not run | A separate MongoDB 8.3.2 instance for ParkUp now runs on port 27018 as replica set `rs0`. It reached PRIMARY, and transaction commit and rollback were both confirmed. The existing standalone service on port 27017 was left untouched. See [DEPLOYMENT.md](DEPLOYMENT.md#local-development) |
