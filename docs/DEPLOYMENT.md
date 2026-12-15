# Deployment

**Purpose:** environments, configuration and runtime requirements. The procedure for deploying is in the `deployment` skill.

**Status:** PENDING APPROVAL (ADR-0012). No environment exists.

## Environments

| Environment | Purpose | Data |
|---|---|---|
| Local | Development | Disposable |
| Test | Automated tests | Created per run |
| Staging | Release rehearsal (PROPOSED) | Synthetic only |
| Production | Real users | Real; never copied to other environments |

## Runtime requirements

- Node.js: an active LTS release, pinned in `package.json` `engines` when scaffolded.
- MongoDB: a replica set in **every** environment if ADR-0005 option A is accepted. For local use, a single-node replica set is enough ([KI-001](KNOWN_ISSUES.md)).
- The API host and any proxy must allow WebSocket upgrades and long-lived connections.
- The client is static output from Vite.
- More than one API process needs a Socket.IO adapter, and sticky sessions if HTTP long-polling stays enabled. The expiry sweeper must be safe to run in several processes at once.

## Configuration (PROPOSED names)

| Variable | Used by | Secret |
|---|---|---|
| `NODE_ENV`, `PORT`, `LOG_LEVEL` | Server | No |
| `MONGODB_URI` | Server | Yes |
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` | Server | Yes |
| `CLIENT_ORIGIN` | Server, for CORS | No |
| `VITE_API_URL` | Client build | No: public |

Add a variable here, to `.env.example` and to the configuration schema in the same change.

## Health checks

`GET /health/live` reports that the process is running. `GET /health/ready` also checks the database. Neither exposes versions or configuration.

## Monitoring

Watch at least: error rate, response time, reservation conflicts (`409`), transaction retries, sweeper delay and connected sockets. A daily query for overlapping blocking reservations must return zero; anything else is an incident.

## Backups

Automatic daily backups before real users arrive. A restore must be rehearsed; an untested backup does not count.

## Rollback

Every release names the version it can return to. Migrations must leave the previous version working, as described in [the migration workflow](WORKFLOWS.md#6-database-migration).
