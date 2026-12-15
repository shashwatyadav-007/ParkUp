# Coding Standards

**Purpose:** how ParkUp code is written. Process rules are in [ENGINEERING_RULES.md](ENGINEERING_RULES.md); schema and index rules in [DATABASE_DESIGN.md](DATABASE_DESIGN.md); endpoint conventions in [API_SPECIFICATION.md](API_SPECIFICATION.md).

Approved libraries, and when each may be installed, are in ADR-0010.

## 1. JavaScript and TypeScript

The server is JavaScript and the client is TypeScript (ADR-0013). These rules apply to both.

- ES modules, `const` by default, `===`, `async`/`await` rather than promise chains.
- Names: `camelCase` for values and functions, `PascalCase` for components and classes, `UPPER_SNAKE_CASE` for constants. Booleans read as questions: `isActive`, `hasExpired`.
- Files: `PascalCase.tsx` for components, `useThing.ts` for hooks, `reservation.service.js` for server modules.
- Named exports only, except where a tool requires a default.
- A function does one thing. Return early instead of nesting. Past three parameters, take an object.
- No magic values: booking policies come from configuration.
- Comments explain why, not what. No commented-out code. A `TODO` carries a KNOWN_ISSUES ID.
- Document exported service functions with JSDoc, including the errors they throw.
- Never leave a promise unhandled.

### TypeScript (client only)

- Strict mode stays on. No `any`, and no `@ts-ignore`; use `unknown` and narrow it.
- Treat data from the network as `unknown` until it has been checked. A type assertion is not a check.
- Model states as discriminated unions, so that an unhandled state fails to compile.
- Type component props and exported functions. Let inference handle the rest.

## 2. React

- Function components only. Organise by feature, as in [ARCHITECTURE.md](ARCHITECTURE.md).
- Separate fetching from display: hooks load data; presentational components receive props.
- Components never call `fetch` or the socket directly; they go through a feature hook.
- Do not copy props or server data into state. Compute derived values during render.
- `useEffect` is for synchronising with external systems only. Every subscription cleans up after itself.
- Keys are stable identifiers, never array indexes for dynamic lists.
- Every data view handles four states: loading, error, empty and ready.
- Reserving a slot disables repeat submission, reuses one idempotency key across retries, and treats `409` as a normal outcome with a clear message.
- No optimistic "booked" display: show it only after the server confirms.
- Accessibility: semantic elements, labelled inputs, visible focus, full keyboard use. Never show slot status by colour alone.

### Tailwind CSS

- Use theme tokens. Arbitrary values such as `w-[437px]` need a reason.
- Extract a component when a class pattern repeats three times.
- Write complete class names. Tailwind cannot detect names assembled from fragments.
- Design mobile first.

## 3. Express

- Follow the layer responsibilities in [ARCHITECTURE.md](ARCHITECTURE.md#server-layers).
- Middleware order: request ID, logging, security headers, CORS, rate limit, body parser, routes, 404, error handler.
- Per-route order: authenticate, authorize role, validate, controller.
- Services take plain arguments and return plain data or throw. They are testable without HTTP.
- Read `process.env` only in `config/`, which validates it at startup and stops the process if it is invalid.
- Create the app separately from starting the server, so tests can import it.
- On `SIGTERM`: stop accepting work, close sockets, then close the database.

## 4. Validation

- Validate body, params and query against a schema at the boundary, and use only the parsed result afterwards.
- Reject unknown fields. This also blocks setting `role` or `status` through a request.
- Never pass request objects into a query or update. Build filters from validated scalars, so `{ "$gt": "" }` cannot become an operator.
- Client validation is for convenience; the server never relies on it.

## 5. Error handling

- Throw `AppError(code, httpStatus, message, details)` for expected failures, using codes from the API specification.
- One error middleware builds every error response and maps validation, cast and duplicate-key errors.
- Unexpected errors are logged with their stack and returned as `INTERNAL_ERROR` with no detail.
- Express 5 forwards rejected promises from handlers, so wrappers are unnecessary. On Express 4 they would be required.
- Catch only to add context, translate or recover. Never swallow an error.
- An uncaught exception is logged, then the process exits and is restarted.

## 6. Reservation code

[BOOKING_RULES.md §4](BOOKING_RULES.md#4-concurrency-obligations) is mandatory. In code:

- One slot-lock function is the only way to change a reservation's status or window, or a slot's status. Follow the step order in [BOOKING_RULES.md §8](BOOKING_RULES.md#8-transaction-ordering).
- The lock uses `$inc`. A `$set` that may write the same value is not a lock.
- No `findById` → modify → `save()` for state transitions; use a conditional update and check the result.
- Let database errors leave the transaction callback. Keep no state outside it that a second run would corrupt.
- Inject the clock, and read it after the lock on every attempt.
- Every change to this code ships with a concurrency test.

## 7. Socket.IO

- Authenticate during the handshake. Authorize each room join.
- Validate incoming payloads as strictly as REST bodies, and always acknowledge.
- Only publishers emit, and only after commit. Each side keeps event names in one constants file that matches the API specification.
- The client refetches on every `connect`, including reconnections.
- Remove listeners on unmount, passing the same handler reference.
- If connection state recovery is enabled, note that it skips middleware by default. Set `skipMiddlewares: false` so authentication runs again.

## 8. Logging

- Structured JSON through one logger. No `console.*` in committed application code.
- Every line in a request carries `requestId`; add `userId` and `reservationId` where relevant.
- `error`: needs attention. `warn`: unusual but handled. `info`: business events. `debug`: development only.
- A lost booking race is `info`, not `error`.
- Never log passwords, tokens, cookies, authorization headers or full request bodies.

## 9. Testing

Write tests as [TESTING_STRATEGY.md](TESTING_STRATEGY.md) describes. Name them by behaviour: `rejects a window that overlaps a confirmed reservation`.
