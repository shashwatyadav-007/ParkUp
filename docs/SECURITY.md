# Security

**Purpose:** the controls ParkUp must have and the threats they address. How to perform an audit is in the `security-audit` skill.

**Status:** Controls are binding requirements. The token design is PROPOSED (ADR-0007) and the role model is PROPOSED (ADR-0008).

## Assets

Account credentials and sessions; drivers' personal data and movements (a booking reveals where someone will be); the integrity of reservations.

## Authentication

- Hash passwords with Argon2id from `node:crypto` (ADR-0010), using a random salt of at least 16 bytes per password. Store the salt and cost parameters with the hash, and compare with `timingSafeEqual`. Cost settings are chosen when authentication is specified.
- Minimum length 12, no composition rules, maximum 128.
- Login failure gives one message whether or not the email exists, with comparable timing.
- Rate-limit login, registration and refresh by IP and by account.
- JWTs pin the algorithm on verification and check issuer, audience and expiry. They carry only the user ID, role and standard claims.
- Signing secrets have at least 256 bits of entropy and differ between environments and token types.
- Tokens never go in `localStorage`, `sessionStorage` or URLs.
- If ADR-0007 option A is accepted: refresh tokens rotate on each use, and reuse of an old one revokes the whole family.
- Changing a password or disabling an account revokes its sessions.

## Authorization

- Deny by default: every route states its access, and one without a statement is a defect.
- Check role in middleware and **resource ownership in the service**. Role alone is never enough.
- Put ownership in the query where possible: `{ _id, driverId: user.id }`.
- Return 404 for another user's resource, so its existence is not revealed.
- Client-side route guards are for convenience only.
- Role and owner are never accepted from request input.

## Input and output

- Validation rules are in [CODING_STANDARDS.md §4](CODING_STANDARDS.md#4-validation). They are the defence against operator injection and mass assignment.
- Limit body size. Cap page size. Do not build regular expressions from raw user input.
- Responses come from an explicit field list, never a whole document.
- Avoid `dangerouslySetInnerHTML`. Set a Content Security Policy.

## Transport and browser

- HTTPS everywhere outside local development, with HSTS.
- CORS allows named origins only; never a wildcard with credentials. Socket.IO needs its own matching setting.
- Cookie-authenticated endpoints need CSRF protection: `SameSite` plus an origin check.

## Real-time

- Authenticate in the handshake `auth` field, not the query string.
- Authorize each subscription. Disconnect a socket when its session is revoked or its token expires.
- Rate-limit incoming events and cap message size.

## Booking abuse

- Limit active reservations per driver and rate-limit creation, so holds cannot be used to block a facility.
- Use the server clock for every decision.

## Secrets and dependencies

- Secrets live in environment variables. `.env.example` lists names with placeholder values only.
- Anything prefixed `VITE_` is compiled into the client and is public.
- A leaked secret is rotated first; cleaning Git history comes second.
- Run `npm audit` before each release. A serious reachable advisory blocks it.

## Privacy

Collect only what a reservation needs. A retention period for old reservations is PENDING APPROVAL.

## Release gate

No public release while a critical or high finding is open.
