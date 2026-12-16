# Changelog

**Purpose:** notable changes by release, for people using or operating ParkUp. Day-to-day progress is in [MEMORY.md](MEMORY.md) and the iteration logs.

Format: [Keep a Changelog](https://keepachangelog.com). Versions: [Semantic Versioning](https://semver.org). Use the headings Added, Changed, Deprecated, Removed, Fixed and Security.

## [Unreleased]

### Added

- Browse parking facilities, floors and slots, with availability for a chosen time.
- Reserve a slot, confirm it within five minutes, and see or cancel your own bookings. No account is needed yet: a booking belongs to the browser that made it.
- `npm run seed` creates eight demonstration facilities in Bengaluru.
- Search by locality, address, landmark and PIN code; filter by vehicle, cover, price, opening hours, EV charging and features; sort by price or distance.
- Saved vehicles, estimated costs in rupees, booking references with a QR code, and booking history.
- Administration of facilities, rates, opening hours and slots, with bookings and occupancy.
- English and Kannada.
- Server with validated configuration, a replica-set check at startup, and liveness and readiness endpoints.
- `HOST` setting. The server accepts connections only from its own machine unless this is changed.
- Client page showing live server and database status.
- Engineering documentation and Claude Code environment.
