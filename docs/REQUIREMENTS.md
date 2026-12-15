# Requirements

**Purpose:** what the system must do, as numbered and testable statements. How it does so belongs in other documents.

**Source column:** STATED means it comes from the project brief. PROPOSED means it was drafted to complete the picture and needs owner approval before implementation.

Delivery status is not tracked here; see [MEMORY.md](MEMORY.md).

## Functional requirements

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
| FR-RES-3 | An unconfirmed hold releases the slot automatically | PROPOSED |
| FR-RES-4 | A driver can view and cancel their own reservations | PROPOSED |
| FR-RES-5 | Repeating a reservation request with the same idempotency key creates only one reservation | PROPOSED |
| FR-RES-6 | An operator can check a driver in and out | PROPOSED |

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

## Changing a requirement

Keep IDs permanent: mark a dropped requirement WITHDRAWN rather than reusing its number. Tests and commits refer to these IDs.
