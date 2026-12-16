# API Specification

**Purpose:** the contract between client and server: REST conventions, endpoints, error codes and socket events.

**Status:** The conventions are engineering standards. The health checks are ACCEPTED (FR-SYS-2) and implemented. The endpoints under [Implemented for the MVP](#implemented-for-the-mvp) were requested by the owner on 2026-12-16 and exist. All other endpoints and events are PROPOSED and not implemented.

## REST conventions

- Base path `/api/v1`, except for the [health checks](#health-checks). A breaking change needs a new version or a coordinated release.
- Plural nouns, kebab-case when more than one word: `/facilities`, `/slots`. State transitions are sub-resources named for the action: `POST /reservations/:id/cancel`.
- JSON fields are camelCase. Times are ISO 8601 in UTC. Identifiers are strings named `id`.
- Lists are always paginated: `?page=1&limit=20`, with `limit` capped at 100.
- Unknown body fields are rejected.
- Every response carries its request ID in the `X-Request-Id` header.

### Responses

```jsonc
// Success
{ "data": { } }
// List
{ "data": [ ], "meta": { "page": 1, "limit": 20, "total": 57 } }
// Error
{ "error": { "code": "SLOT_UNAVAILABLE", "message": "That slot was just taken.", "details": [], "requestId": "..." } }
```

Clients branch on `code`, never on `message`. `details` lists field errors as `{ "field", "message" }`.

### Status and error codes

| HTTP | Codes | When |
|---|---|---|
| 400 | `VALIDATION_FAILED` | Malformed or invalid input |
| 401 | `UNAUTHENTICATED`, `TOKEN_EXPIRED`, `INVALID_CREDENTIALS` | No valid identity |
| 403 | `FORBIDDEN` | The role does not allow the action |
| 404 | `NOT_FOUND` | Missing, or exists but belongs to someone else |
| 409 | `SLOT_UNAVAILABLE`, `HOLD_EXPIRED`, `INVALID_STATE`, `EMAIL_TAKEN`, `IDEMPOTENCY_MISMATCH` | Valid request, conflicting state |
| 422 | `BOOKING_POLICY_VIOLATION` | Valid format, but breaks a booking policy |
| 429 | `RATE_LIMITED` | Too many requests |
| 503 | `RETRY_LATER` | The slot was too busy to finish in time (ADR-0005). Repeat with the same idempotency key; a `Retry-After` header says when |
| 503 | `SERVICE_UNAVAILABLE` | The server is not ready; used by the readiness check |
| 500 | `INTERNAL_ERROR` | Unexpected; no internal detail is exposed |

Success uses 200, 201 for creation, and 204 when there is no body.

## Implemented for the MVP

There are no accounts yet (ADR-0007, ADR-0008). `POST /session` gives a browser an anonymous guest session, in an `httpOnly` cookie, and that guest is the driver. Changes sent with an `Origin` other than the client's get `403 FORBIDDEN`.

Administrators are guests who gave the server's `ADMIN_ACCESS_KEY`; that lasts eight hours. It stands in for roles until ADR-0008 is decided. Every `/admin` route but `/admin/session` answers `403 FORBIDDEN` to anyone else.

Money is in whole paise. Times of day are minutes after midnight in Asia/Kolkata, 0 to 1440.

| Method and path | Access | Answer |
|---|---|---|
| `POST /session` | Public | `204`. Keeps a valid session, otherwise sets a new cookie |
| `GET /localities` | Public | List of `{ name, facilityCount }` |
| `GET /facilities` | Public | List of facilities. Filters below |
| `GET /facilities/:id` | Public | One active facility |
| `GET /facilities/:id/availability?startAt&endAt` | Public | `{ facilityId, startAt, endAt, floors: [{ level, name, slots: [{ id, code, type, vehicleType, availability }] }] }`, where `availability` is `AVAILABLE`, `RESERVED` or `UNAVAILABLE` (out of service) |
| `GET /facilities/:id/quote?slotId&startAt&endAt` | Public | A price, and `isOpen` for that window |
| `GET`, `POST /vehicles`, `DELETE /vehicles/:id` | Guest (own) | `{ id, registration, type, model }`. A repeated number gives `409 VEHICLE_EXISTS` |
| `POST /reservations` | Guest | As [below](#post-reservations), with an optional `vehicleId` |
| `GET /reservations?view` | Guest (own) | List, latest start first. `view` is `upcoming`, `past` or `cancelled`; without it, all |
| `POST /reservations/:id/confirm`, `/cancel` | Owning guest | The reservation |
| `GET`, `POST`, `DELETE /admin/session` | Guest | Whether the caller is an administrator; sign in with `{ accessKey }`; sign out |
| `GET`, `POST /admin/facilities`, `PUT /admin/facilities/:id` | Administrator | Facilities, also inactive ones. `409 NAME_TAKEN`; `409 INVALID_STATE` when a floor or vehicle type still has slots |
| `GET`, `POST /admin/facilities/:id/slots` | Administrator | Slots; adding takes `{ floor, type, vehicleType, codes }`, all or none. `409 SLOT_CODE_TAKEN` |
| `PATCH /admin/slots/:id` | Administrator | Takes `{ status }`. `409 INVALID_STATE` while the slot has reservations |
| `GET /admin/bookings?facilityId&reference` | Administrator | Every driver's reservations, without saying whose |
| `GET /admin/occupancy` | Administrator | Per facility: `slotCount`, `outOfService`, `occupiedNow`, `upcoming`, counted from reservations |

**Filters of `GET /facilities`:** `q` (every word must occur in the name, locality, address, PIN code, landmarks or metro station), `locality`, `vehicleType`, `cover`, `hasEvCharging`, `minHourlyPaise`, `maxHourlyPaise`, `openAtMinute`, `isOpen24Hours`, `features` (comma-separated, all required), `latitude` with `longitude`, and `sort` by `name`, `price` or `distance`. Distances are straight lines.

A **facility** has the fields in [facility.schema.js](../server/src/modules/facilities/facility.schema.js), and `id`, `isDemo`, `timeZone`, `distanceMeters`, `slotCount` and `hasEvCharging`.

A **price** is `{ currency: "INR", lines: [{ kind, minutes, ratePaise, amountPaise }], totalPaise }`, where `kind` is `HOURLY`, `PEAK`, `DAILY` or `EV_CHARGING`. It is an estimate; nothing is charged.

A **reservation** is `{ id, reference, status, startAt, endAt, holdExpiresAt, createdAt, cancelledAt, canConfirm, canCancel, vehicle, price, facility: { id, name, address, locality, pinCode }, slot: { id, code, floorName } }`. `vehicle` and `price` are copies from the moment of booking. They and `reference` are null for older reservations. A hold whose time has passed is shown as `EXPIRED`. `canConfirm` and `canCancel` are decided by the server's clock. Knowing a `reference` gives access to nothing.

## Endpoints (PROPOSED, unless listed above)

| Method and path | Access | Serves |
|---|---|---|
| `POST /auth/register` | Public | FR-AUTH-2 |
| `POST /auth/login` | Public | FR-AUTH-1 |
| `POST /auth/refresh` | Refresh cookie | FR-AUTH-1 |
| `POST /auth/logout` | Signed in | FR-AUTH-3 |
| `GET /facilities` | Signed in | FR-FAC-1 |
| `GET /facilities/:id` | Signed in | FR-FAC-1 |
| `GET /facilities/:id/availability?startAt&endAt` | Signed in | FR-FAC-2 |
| `POST /facilities/:id/slots` | Operator of facility, admin | FR-FAC-3 |
| `PATCH /slots/:id` | Operator of facility, admin | FR-FAC-3, FR-FAC-4, FR-RES-9 |
| `POST /reservations` | Driver | FR-RES-1, 2, 5, 7, 9 |
| `GET /reservations` | Driver (own) | FR-RES-4 |
| `POST /reservations/:id/confirm` | Owning driver | FR-RES-3, FR-RES-8 |
| `POST /reservations/:id/cancel` | Owning driver, operator of facility | FR-RES-4 |
| `POST /reservations/:id/check-in` and `/check-out` | Operator of facility | FR-RES-6 |

FR-RES-7 is only partly covered: there is no agreed way yet to request a start of "now" ([KI-005](KNOWN_ISSUES.md)).

### `POST /reservations`

- Header `Idempotency-Key` (a UUID) is required.
- Body: `{ "slotId", "startAt", "endAt" }`. The driver comes from the token, never the body.
- `201` returns the reservation in `HELD` with `holdExpiresAt`. Replaying the same key and body returns the original reservation with `200`.
- Failures: `SLOT_UNAVAILABLE`, `BOOKING_POLICY_VIOLATION`, `IDEMPOTENCY_MISMATCH`, `RETRY_LATER`, `NOT_FOUND`.

### Confirm and cancel

Repeating a confirm or cancel that already succeeded returns the reservation with `200`, so a repeat after a lost response is safe. This applies only to a caller permitted to act on that reservation. For anyone else the answer is `404 NOT_FOUND`, whatever its state, exactly as if it did not exist. The order of checks is in [BOOKING_RULES.md §8](BOOKING_RULES.md#ownership).

Document request and response bodies here for each other endpoint when its feature is specified.

## Health checks

ACCEPTED (FR-SYS-2). Outside `/api/v1`, because hosting tools call them and they do not change with the API version. Public.

| Endpoint | Checks | Success | Failure |
|---|---|---|---|
| `GET /health/live` | The process is running; does not touch the database | `200` with `{ "data": { "status": "ok" } }` | No response |
| `GET /health/ready` | The configured replica set is reachable and reports a writable primary | `200` with `{ "data": { "status": "ready" } }` | `503 SERVICE_UNAVAILABLE` in the standard error shape, within three seconds |

The readiness check only asks the database for its state. It writes nothing, so it does **not** show that the configured database user has permission to write.

Neither reveals versions, configuration, host names or the cause of a failure. The cause goes to the log.

## Socket events (PROPOSED, ADR-0009)

Names are `entity:pastTenseVerb`. Every payload has `version` (contract version, starting at 1) and `occurredAt`.

| Direction | Event | Room | Payload beyond the common fields |
|---|---|---|---|
| Client to server | `facility:subscribe`, `facility:unsubscribe` | - | `{ facilityId }`, with an acknowledgement |
| Server to client | `slot:availabilityChanged` | `facility:<id>` | `{ facilityId, slotId, startAt, endAt, available }` |
| Server to client | `slot:statusChanged` | `facility:<id>` | `{ facilityId, slotId, status }` |
| Server to client | `reservation:updated` | `user:<id>` | `{ reservationId, status, holdExpiresAt }` |

- Facility-room payloads never identify the driver.
- The server places a socket in its own user room; clients cannot request one.
- Acknowledgements use the same `data` or `error` shape as REST.
- Events may be lost or arrive out of order. Treat them as a prompt to update or refetch, not as a ledger.

## Changing the contract

Update this file before the code. Adding an optional field is compatible. Removing, renaming or changing the meaning of one is breaking and needs owner approval.
