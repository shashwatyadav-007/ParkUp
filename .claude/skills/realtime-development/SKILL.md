---
name: realtime-development
description: Build or change ParkUp Socket.IO features such as live slot availability, rooms, handshake authentication, event publishing and reconnection. Use when adding an event, or when clients show stale, missing or duplicated updates.
---

# Real-time development

## Purpose

Keep every viewer's picture close to the truth, while never making correctness depend on event delivery.

## Preconditions

- ADR-0009 is ACCEPTED, and ADR-0007 for authentication.
- The REST endpoint that supplies the same data exists, so clients can recover.

## Workflow

1. Define the event in `docs/API_SPECIFICATION.md`: direction, room, payload. Add its name to the constants file on each side.
2. Choose the narrowest room. Check that nothing in the payload is private to someone else in it.
3. On the server, authenticate in the handshake and authorize the join. Validate the payload and acknowledge it.
4. Publish from the publisher, called by the service after commit.
5. On the client, refetch on every `connect`, resubscribe, then apply events as they arrive.
6. Handle duplicates and wrong order: applying an event twice must be harmless. If unsure, refetch.
7. Clean up on unmount and on sign-out.
8. Test with two real clients: delivery, isolation between rooms, refusal without access, and recovery after a forced disconnection.

## Constraints

- Sockets do not change reservations.
- No emit inside a transaction callback.
- Connection state recovery is an optimisation; `socket.recovered` can be false, so the refetch stays.
- More than one server process requires an adapter, which needs an ADR.

## Verification

- A rolled-back reservation emits nothing.
- A client disconnected during a change shows the correct state after reconnecting.
- Mounting and unmounting repeatedly does not increase the listener count.

## Expected output

The event contract; server and client changes; room and privacy reasoning; results of the two-client and reconnection tests.
