# Changelog

**Purpose:** notable changes by release, for people using or operating ParkUp. Day-to-day progress is in [MEMORY.md](MEMORY.md) and the iteration logs.

Format: [Keep a Changelog](https://keepachangelog.com). Versions: [Semantic Versioning](https://semver.org). Use the headings Added, Changed, Deprecated, Removed, Fixed and Security.

## [Unreleased]

### Added

- Server with validated configuration, a replica-set check at startup, and liveness and readiness endpoints.
- `HOST` setting. The server accepts connections only from its own machine unless this is changed.
- Client page showing live server and database status.
- Engineering documentation and Claude Code environment.
