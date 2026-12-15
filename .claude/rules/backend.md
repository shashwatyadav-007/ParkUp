---
paths:
  - "server/**/*.js"
---

# Server code

Full standard: `docs/CODING_STANDARDS.md` §1, §3 to §5, §8. Layer limits: `docs/ARCHITECTURE.md`. Before finishing, confirm:

- Every route has authentication, role, validation, then controller, or is listed as public in `docs/API_SPECIFICATION.md`.
- Ownership is checked in the service, not only the role in middleware.
- Queries are built from validated scalars, never from `req.body` or `req.query`.
- Errors use codes from the API specification; responses come from an explicit field list.
- `process.env` is read only in `config/`.
- No `console.*`, and no token, password or full body in logs.
