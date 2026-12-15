# Database Design

**Purpose:** collections, fields, relationships and indexes, plus the rules for changing them.

**Status:** Schema design and index rules are engineering standards. The collections are PROPOSED and depend on ADR-0004, 0005, 0007 and 0008.

## Schema rules

1. Every schema sets `timestamps: true` and keeps `strict` enabled.
2. Dates are `Date` values in UTC. Any money is an integer in minor units with a currency code.
3. Enumerations come from one shared constant, used by both schema and service.
4. Reference data that grows or is queried alone; embed only small, bounded data owned by the parent.
5. No unbounded arrays.
6. Secrets such as `passwordHash` use `select: false`.
7. Records with history are deactivated by status, not deleted.
8. Mongoose validators do not run on `update*` and `findOneAndUpdate` by default. Pass `runValidators: true`, and never rely on a validator for a cross-document rule.
9. Mongoose `unique` is an index, not a validator. Handle the duplicate-key error (code 11000).

## Proposed collections

**users**: `email` (lowercased), `passwordHash`, `name`, `role`, `status`

**refreshTokens**: `userId`, `tokenHash`, `familyId`, `expiresAt`, `revokedAt`

**facilities**: `name`, `address`, `location` (GeoJSON point), `timeZone`, `operatorIds`, `status`

**slots**: `facilityId`, `code`, `type`, `status` (`ACTIVE` or `OUT_OF_SERVICE`), `reservationVersion`
A slot does not store whether it is occupied; that is derived from reservations.

**reservations**: `slotId`, `facilityId`, `driverId`, `startAt`, `endAt`, `status`, `holdExpiresAt`, `idempotencyKey`, `cancelledAt`, `cancelledBy`
`facilityId` is copied from the slot so facility-wide queries need no join; a slot never changes facility.

```mermaid
erDiagram
    USERS ||--o{ RESERVATIONS : makes
    USERS ||--o{ REFRESH_TOKENS : has
    FACILITIES ||--o{ SLOTS : contains
    SLOTS ||--o{ RESERVATIONS : receives
    USERS }o--o{ FACILITIES : operates
```

## Index rules

1. Add an index only for a named query or a uniqueness rule, and record it below.
2. Order compound keys by equality, then sort, then range.
3. Confirm use with `explain()`: no `COLLSCAN` on a request path.
4. Drop an index that is a prefix of another, unless it enforces uniqueness.
5. `autoIndex` is off in production; indexes are created by a reviewed deployment step.

## Proposed indexes

| Collection | Index | Serves |
|---|---|---|
| users | `{ email: 1 }` unique | Login |
| refreshTokens | `{ tokenHash: 1 }` unique | Refresh |
| refreshTokens | `{ expiresAt: 1 }` TTL | Clean-up only; code still checks expiry |
| slots | `{ facilityId: 1, code: 1 }` unique | Slot list; no duplicate codes |
| reservations | `{ slotId: 1, status: 1, startAt: 1 }` | Overlap check |
| reservations | `{ facilityId: 1, status: 1, startAt: 1 }` | Facility availability |
| reservations | `{ driverId: 1, startAt: -1 }` | "My reservations" |
| reservations | `{ driverId: 1, idempotencyKey: 1 }` unique, partial where the key exists | Idempotent creation |
| reservations | `{ status: 1, holdExpiresAt: 1 }` | Expiry sweeper |

None of these prevents overlapping windows. That is the job of the mechanism in ADR-0005.

## Transactions

- Require a replica set.
- Pass `session` to every operation; one without it runs outside the transaction.
- Never run operations in parallel (`Promise.all`) inside a transaction; Mongoose documents this as undefined behaviour.
- Keep them short: no network calls, hashing or event publishing inside.

## Schema changes

Follow the [database migration workflow](WORKFLOWS.md#6-database-migration).
