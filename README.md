# ParkUp

A web application for reserving parking slots with live availability. A driver sees which slots are free, reserves one for a time window, and can rely on nobody else holding it.

**Status:** you can search demonstration facilities in Bengaluru, reserve a slot for your vehicle with an estimated cost, and see or cancel your bookings, in English or Kannada. Nothing is charged. There are no accounts yet: bookings belong to the browser that made them.

**Stack:** React, TypeScript, Vite and Tailwind CSS in `client/`; Node.js, Express, MongoDB and Mongoose in `server/`. Socket.IO and JWT are planned.

## Set up

Commands are for PowerShell, from the repository root.

**You need**

- Node.js 24.15 or later, but below 25
- MongoDB 8.3.2 running as the replica set `rs0` on `127.0.0.1:27018`. [Set it up and start it](docs/DEPLOYMENT.md#local-development) first. An ordinary standalone MongoDB will be refused.

**Install and configure**

```powershell
npm ci
Copy-Item server/.env.example server/.env
Copy-Item client/.env.example client/.env
```

The example values suit the setup above. Never commit a `.env` file.

**Create the demonstration facilities**, once. Running it again changes nothing:

```powershell
npm run seed
```

**Run**, in two terminals:

```powershell
npm run dev:server
npm run dev:client
```

Open <http://localhost:5173>. You should see eight demonstration facilities. "System status" shows whether the server and database are healthy.

**Administration** stays closed until `server/.env` has an access key. This adds a random one and shows it; restart the server afterwards:

```powershell
$key = node -p "crypto.randomBytes(32).toString('base64url')"; Add-Content server/.env "`nADMIN_ACCESS_KEY=$key"; $key
```

## Commands

| Command | Does |
|---|---|
| `npm run seed` | Creates the demonstration facilities in the database from `server/.env` |
| `npm test` | Runs all tests |
| `npm run lint` | Checks the code for problems |
| `npm run typecheck` | Checks the client's types |
| `npm run format` / `npm run format:check` | Formats the code, or only checks it |
| `npm run build` | Builds the client into `client/dist` |

The tests start their own temporary database and never use yours. The first run downloads MongoDB 8.3.2 for this, about 880 MB, once.

## If something goes wrong

| What you see | What to do |
|---|---|
| `Invalid configuration; the server did not start` | Read `problems` in that line. It names each setting to fix in `server/.env` |
| `Could not use the MongoDB replica set "rs0"` | MongoDB is probably not running. It must be started by hand after each restart of the computer: see the [start command](docs/DEPLOYMENT.md#local-development) |
| `VITE_API_URL must be set` | Create `client/.env` as above |
| The page says the server did not answer, but it is running | `CLIENT_ORIGIN` in `server/.env` must match the address in the browser exactly, and `VITE_API_URL` in `client/.env` must be the server's address |
| `EADDRINUSE` or `Port 5173 is already in use` | Stop the other program that is using the port |

## Documentation

- [Project overview](docs/PROJECT_OVERVIEW.md): what it is and who it serves
- [Current state](docs/MEMORY.md): progress and next steps
- [Decisions](docs/DECISIONS.md): what has been approved and what is open
- [Architecture](docs/ARCHITECTURE.md) and [booking rules](docs/BOOKING_RULES.md)
- [Testing](docs/TESTING_STRATEGY.md)
- [Engineering rules](docs/ENGINEERING_RULES.md): how to contribute
