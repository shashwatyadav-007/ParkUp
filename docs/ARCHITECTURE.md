# Architecture

**Purpose:** the system's parts, their responsibilities, and how data moves between them.

**Status:** The stack is ACCEPTED (ADR-0001). The layout, layers and reservation flow are ACCEPTED (ADR-0003, ADR-0005). The real-time model (ADR-0009) and the expiry sweeper (ADR-0006) are PROPOSED.

**Built so far:** the workspaces, the server's configuration, database connection, logging, error handling and health module, the facilities, slots, pricing, reservations, vehicles, guest session and administration modules, and the client's pages for them in English and Kannada. A map is prepared for in `client/src/features/map/`, but no provider is chosen. Everything else here describes what is planned.

## System context

```mermaid
flowchart LR
    B[Browser: React client] -->|REST over HTTPS| E[Express API]
    E -->|Socket.IO notifications| B
    E --> S[Services]
    S --> M[(MongoDB)]
    J[Expiry sweeper] --> S
```

The API and Socket.IO share one HTTP server and one Node.js process at first.

## Layout

The client is TypeScript (ADR-0013) and the server is JavaScript (ADR-0001). npm workspaces: the root `package.json` and lockfile cover both `client` and `server`. Folders are created when first needed.

```
package.json
client/src/
  app/          providers, router, application shell
  features/     auth/ facilities/ reservations/ status/  (components, hooks, API calls)
  components/   shared presentational UI
  config/       validated build-time settings
  services/     HTTP client, socket client
server/src/
  config/       validated environment, database connection
  modules/      auth/ users/ facilities/ slots/ reservations/
                each: *.routes.js *.controller.js *.service.js *.model.js *.schema.js
  middleware/   authentication, authorization, validation, errors
  realtime/     socket setup, authentication, publishers
  jobs/         expiry sweeper
  utils/
```

Avoid naming any directory `lib/`, `build/` or `dist/` unless it is generated output ([KI-002](KNOWN_ISSUES.md)).

## Server layers

| Layer | Owns | Must not |
|---|---|---|
| Route | Path, method, middleware order | Contain logic |
| Controller | Translating HTTP to a service call and back | Query models or apply business rules |
| Service | Business rules, transactions, resource-level authorization | Know about `req`, `res` or sockets |
| Model | Schema, indexes, document-level validation | Contain workflows |
| Publisher | Turning committed changes into socket events | Change state |

Dependencies point downward only. A module uses another module through its service, never its model.

## Reservation flow

```mermaid
sequenceDiagram
    participant C as Client
    participant R as Controller
    participant S as Reservation service
    participant D as MongoDB
    participant P as Publisher
    C->>R: POST reservation with Idempotency-Key
    R->>S: validated input and user
    S->>D: slot lock, then reserve, in one transaction (ADR-0005)
    alt committed
        D-->>S: reservation
        S-->>R: reservation
        S->>P: publish after commit
        P-->>C: slot change to facility room
        R-->>C: 201
    else lost the race
        D-->>S: overlap found
        S-->>R: conflict error
        R-->>C: 409 SLOT_UNAVAILABLE
    else retry limit reached
        S-->>R: retry error
        R-->>C: 503 RETRY_LATER
    end
```

The slot-lock function belongs to the slots module and is the only writer of reservation and slot status. Steps inside the transaction are in [BOOKING_RULES.md §8](BOOKING_RULES.md#8-transaction-ordering).

If the process stops between commit and publish, the event is lost but the booking is safe. Clients correct themselves on their next fetch.

## Client state

| Kind | Lives in |
|---|---|
| Data from the server | Server-state cache (ADR-0010); socket events update or invalidate it |
| Form and view state | The nearest component |
| Session | Auth provider |

The client never decides that a slot is available. It displays the server's answer and handles a 409 as a normal result.

## Cross-cutting concerns

Security is in [SECURITY.md](SECURITY.md), contracts in [API_SPECIFICATION.md](API_SPECIFICATION.md), storage in [DATABASE_DESIGN.md](DATABASE_DESIGN.md), runtime topology in [DEPLOYMENT.md](DEPLOYMENT.md).
