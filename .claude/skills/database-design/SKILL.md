---
name: database-design
description: Design or change ParkUp MongoDB collections, Mongoose schemas, indexes, transactions and migrations. Use when adding or altering a model or index, diagnosing a slow query, or planning a data migration.
---

# Database design

## Purpose

Model data around real queries and consistency rules, and change it without losing any.

## Preconditions

- The queries and writes the change must support are known.
- `docs/DATABASE_DESIGN.md` has been read. For reservations or slots, so has ADR-0005.

## Workflow

1. List each query with its filter, sort, expected size and frequency.
2. List the rules the data must obey. Sort them into: enforced by schema, by unique index, by guarded write, or by service logic. Prefer the earliest that works.
3. Choose to embed or reference, following the schema rules.
4. Define each index from a listed query. State which query it serves.
5. Look for races: which rule could two simultaneous writes break? Name the mechanism that stops them.
6. Update `docs/DATABASE_DESIGN.md`, then the model.
7. If data already exists, follow the migration workflow in `docs/WORKFLOWS.md` §6.
8. Run `explain('executionStats')` on realistic data for each request-path query.

## Constraints

- An index on `startAt` and `endAt` cannot prevent overlaps. Never claim it does.
- TTL indexes are for clean-up, never for correctness or for records with history.
- No destructive command on shared data without owner approval and a confirmed backup.
- Unique-index changes check for existing duplicates first.

## Verification

- Plans show `IXSCAN`, with documents examined close to documents returned.
- Integration tests prove each uniqueness and consistency rule.
- A migration has been rehearsed, rerun safely, and its counts reconciled.

## Expected output

Schema and index changes with the query each serves; consistency analysis; `explain` results; migration and rollback plan if needed.
