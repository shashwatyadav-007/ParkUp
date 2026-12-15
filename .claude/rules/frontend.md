---
paths:
  - "client/**/*.{ts,tsx,css}"
---

# Client code

Full standard: `docs/CODING_STANDARDS.md` §1, §2, §7. Before finishing, confirm:

- Strict TypeScript: no `any`, and network data is `unknown` until checked.
- Components get data through feature hooks, never from `fetch` or the socket directly.
- Loading, error, empty and ready states all exist.
- Nothing shows as booked until the server confirms it; `409` has its own message.
- Effects clean up; socket listeners are removed with the same handler reference.
- The view refetches after a socket reconnection.
- Tokens are not in web storage, and no secret is in a `VITE_` variable.
- It works by keyboard, at 360 px, and without relying on colour.
