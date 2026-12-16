# Deployment

**Purpose:** environments, configuration and runtime requirements. The procedure for deploying is in the `deployment` skill.

**Status:** The local development database is set up ([below](#local-development)); the application foundation runs against it. Hosting, staging and production are PENDING APPROVAL (ADR-0012), and none of them exists.

## Environments

| Environment | Purpose | Data |
|---|---|---|
| Local | Development | Disposable |
| Test | Automated tests | Created per run |
| Staging | Release rehearsal (PROPOSED) | Synthetic only |
| Production | Real users | Real; never copied to other environments |

## Runtime requirements

- Node.js: `>=24.15.0 <25`, set in `package.json` `engines`. ADR-0010 needs at least 24.7; the test tool jsdom needs 24.15. Native Argon2id must be confirmed on the production runtime (ADR-0010, RT-1 in [TESTING_STRATEGY.md](TESTING_STRATEGY.md#required-runtime-checks)).
- MongoDB: a replica set in **every** environment (ADR-0005), configured as below.
- The API host and any proxy must allow WebSocket upgrades and long-lived connections.
- The client is static output from Vite.
- More than one API process needs a Socket.IO adapter, and sticky sessions if HTTP long-polling stays enabled. The expiry sweeper must be safe to run in several processes at once.

## Replica-set configuration

Required by ADR-0005, because a standalone server cannot run transactions. At startup the server checks that the database reports the replica-set name given in `MONGODB_URI` and has a writable primary, and refuses to start otherwise.

Settings for reservation transactions in every environment: primary reads, read concern `snapshot`, write concern `majority`, and an explicit retry time limit.

### Local development

Set up on the Windows development machine on 2026-12-16. **For local development only:** authentication is not enabled, so it must never listen on anything but `127.0.0.1` or hold real user data.

| Setting | Value |
|---|---|
| MongoDB version | 8.3.2 |
| Address | `127.0.0.1:27018` |
| Replica set | `rs0`, one member |
| Database | `parkup` |
| Configuration | `D:\MongoDB\ParkUp\mongod.cfg` |
| Data directory | `D:\MongoDB\ParkUp\data` |
| Log | `D:\MongoDB\ParkUp\log\mongod.log` |
| Connection string | `mongodb://127.0.0.1:27018/parkup?replicaSet=rs0` |

One member is enough for transactions, but gives no redundancy.

The machine also has a separate standalone MongoDB service named `MongoDB` on port 27017. It does not belong to ParkUp: do not reconfigure, stop or use it. Transactions fail there.

**Start.** The instance is not a Windows service, so start it by hand after every reboot, in a normal PowerShell window:

```powershell
Start-Process -FilePath 'C:\Program Files\MongoDB\Server\8.3\bin\mongod.exe' -ArgumentList '--config','D:\MongoDB\ParkUp\mongod.cfg' -WindowStyle Hidden
```

**Check.** Expect one listener on `127.0.0.1`:

```powershell
Get-NetTCPConnection -LocalPort 27018 -State Listen
```

**Stop.** In MongoDB Compass, connect to `mongodb://127.0.0.1:27018/?directConnection=true` and run this in its shell. It checks the port first, so it cannot stop the other server:

```js
if (db.adminCommand({ getCmdLineOpts: 1 }).parsed.net.port === 27018) { db.getSiblingDB('admin').shutdownServer() } else { print('Wrong server: nothing was stopped') }
```

A connection error afterwards is expected. Never stop it by process name (`Stop-Process -Name mongod` or `taskkill /IM mongod.exe`): that would also target the other server.

**Do not run `rs.initiate()` again.** The replica-set configuration is stored in the data directory. It is needed only when setting up a new machine with an empty data directory, once:

```js
rs.initiate({ _id: 'rs0', members: [{ _id: 0, host: '127.0.0.1:27018' }] })
```

What has not been verified yet is listed in [MEMORY.md](MEMORY.md#not-yet-verified).

### Automated tests

A one-member replica set started by mongodb-memory-server, pinned as described in ADR-0010. It does not use the local service.

### Production

- Three data-bearing voting members in separate failure zones. Avoid replacing one with an arbiter: `majority` writes can then stall when a data member is down.
- Authentication and TLS between clients and members, and between members. Members are not reachable from the public internet.
- The connection string names the replica set and all members, or is the managed provider's equivalent.
- Rehearse a failover while reservations are being made. No confirmed reservation may be lost.
- Hosting is undecided (ADR-0012). A managed service must support multi-document transactions.

## Configuration

The JWT names are PROPOSED and not read yet. The server checks the others at startup and refuses to start if one is missing or invalid. Development and build of the client do the same for `VITE_API_URL`.

| Variable | Used by | Secret |
|---|---|---|
| `NODE_ENV` (default `development`), `PORT` (default 4000), `LOG_LEVEL` (default `info`) | Server | No |
| `HOST`, the IP address to listen on (default `127.0.0.1`, this machine only) | Server | No |
| `MONGODB_URI`, with a database name and `replicaSet` | Server | Yes |
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` | Server | Yes |
| `ADMIN_ACCESS_KEY`, optional, at least 32 characters. Opens the administration pages | Server | Yes |
| `CLIENT_ORIGIN`, with no path or trailing slash | Server, for CORS | No |
| `VITE_API_URL` | Client build | No: public |

With the default `HOST`, no other machine can reach the server. Keep it that way in development. An environment that must accept outside connections has to set `HOST` on purpose; which value is part of the hosting decision (ADR-0012).

Add a variable here, to `.env.example` and to the configuration schema in the same change.

## Health checks

Use `GET /health/live` to decide whether to restart the process, and `GET /health/ready` to decide whether to send it traffic. Their contract is in [API_SPECIFICATION.md](API_SPECIFICATION.md#health-checks).

## Monitoring

Watch at least: error rate, response time, reservation conflicts (`409`), transaction retries, retry exhaustion (`503 RETRY_LATER`), sweeper delay and connected sockets. A daily query that checks [INV-7](BOOKING_RULES.md#1-invariants) must return zero; anything else is an incident.

## Backups

Automatic daily backups before real users arrive. A restore must be rehearsed; an untested backup does not count.

## Rollback

Every release names the version it can return to. Migrations must leave the previous version working, as described in [the migration workflow](WORKFLOWS.md#6-database-migration).
