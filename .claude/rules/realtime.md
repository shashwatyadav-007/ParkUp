---
paths:
  - "server/**/realtime/**"
  - "client/**/*socket*"
---

# Socket.IO code

Full standard: `docs/CODING_STANDARDS.md` §7. Event contract: `docs/API_SPECIFICATION.md`.

- Sockets notify; they never change reservations.
- Emit only after the database commit, only from publishers, using event names from this side's constants file, which matches the API specification.
- Authenticate the handshake, and authorize each room join.
- Facility rooms never receive driver identity.
- Assume events are lost, duplicated or out of order.
