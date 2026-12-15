# Requirements

**Purpose:** what the system must do, as numbered and testable statements. How it does so belongs in other documents.

**Source column:** STATED means it comes from the project brief. APPROVED means the owner accepted it later, through the ADR named. ACCEPTED means the owner approved it directly, on the date given. PROPOSED means it was drafted to complete the picture and needs owner approval before implementation.

Delivery status is not tracked here; see [MEMORY.md](MEMORY.md).

## Functional requirements

### System

| ID | Requirement | Source |
|---|---|---|
| FR-SYS-1 | A developer can install, configure, start, lint and test the client and server by following the documentation. The server refuses to start if its configuration is invalid or its database is not a replica set | ACCEPTED 2026-12-16 |
| FR-SYS-2 | The server reports whether it is running, and whether it is ready to serve requests | ACCEPTED 2026-12-16 |

### Accounts

| ID | Requirement | Source |
|---|---|---|
| FR-AUTH-1 | A user can authenticate and receive JWT-based credentials | STATED |
| FR-AUTH-2 | A visitor can register as a driver with email and password | PROPOSED |
| FR-AUTH-3 | A user can log out, which ends the session on the server | PROPOSED |
| FR-AUTH-4 | Each protected action is limited by role and by ownership of the resource | PROPOSED |

### Facilities and slots

| ID | Requirement | Source |
|---|---|---|
| FR-FAC-1 | A driver can browse facilities and view their slots | PROPOSED |
| FR-FAC-2 | A driver can see which slots are free for a chosen time window | PROPOSED |
| FR-FAC-3 | An operator can create and edit slots in facilities they manage | PROPOSED |
| FR-FAC-4 | An operator can take a slot out of service without deleting its history | PROPOSED |

### Reservations

| ID | Requirement | Source |
|---|---|---|
| FR-RES-1 | A driver can reserve an available slot | STATED |
| FR-RES-2 | Two reservations can never block the same slot for overlapping windows, including under concurrent requests | STATED |
| FR-RES-3 | An unconfirmed hold releases the slot automatically once its time passes | APPROVED (ADR-0005) |
| FR-RES-4 | A driver can view and cancel their own reservations | PROPOSED. How cancellation stays consistent is settled in ADR-0005 |
| FR-RES-5 | Repeating a reservation request with the same idempotency key creates only one reservation, and returns the original | APPROVED (ADR-0005) |
| FR-RES-6 | An operator can check a driver in and out | PROPOSED |
| FR-RES-7 | A driver can reserve for a future time window, or starting immediately | APPROVED (ADR-0004) |
| FR-RES-8 | An expired hold can never be confirmed, including after someone else has reserved its window | APPROVED (ADR-0005) |
| FR-RES-9 | A slot cannot be taken out of service and booked at the same moment | APPROVED (ADR-0005) |

### Live updates

| ID | Requirement | Source |
|---|---|---|
| FR-RT-1 | Viewers of a facility see availability changes without refreshing | STATED |
| FR-RT-2 | After a reconnection, the displayed availability is corrected automatically | PROPOSED |

## Non-functional requirements

All numeric targets are PROPOSED.

| ID | Requirement |
|---|---|
| NFR-1 | Zero double bookings with 50 simultaneous requests for one slot and window |
| NFR-2 | 95% of API reads complete within 300 ms and reservation writes within 800 ms, at 100 concurrent users |
| NFR-3 | 95% of connected viewers receive an availability change within 2 seconds |
| NFR-4 | Core driver flows meet WCAG 2.2 level AA and work from 360 px width |
| NFR-5 | Server restarts lose no confirmed reservation |
| NFR-6 | The security controls in [SECURITY.md](SECURITY.md) are met before any public release |
| NFR-7 | A reservation request that cannot finish within its retry limit fails clearly, leaves no partial change, and can be repeated safely |

## Changing a requirement

Keep IDs permanent: mark a dropped requirement WITHDRAWN rather than reusing its number. Tests and commits refer to these IDs.
