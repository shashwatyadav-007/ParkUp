# Project Overview

**Purpose:** what ParkUp is, who it serves, and the vocabulary every other document uses.

## Product

ParkUp is a web application for reserving parking slots with live availability. A driver sees which slots are free, reserves one, and can trust that nobody else holds the same slot for the same time.

## Problem

Drivers arrive without knowing whether a space exists. Operators cannot show accurate occupancy. Where booking does exist, stale availability leads to two people being promised one slot.

## Users

Role names and boundaries are PROPOSED in ADR-0008.

| User | Needs |
|---|---|
| Driver | Find a free slot, reserve it, manage their bookings |
| Operator | Maintain facilities and slots, see live occupancy |
| Administrator | Manage users and oversee all facilities |

## What success looks like

1. No slot is ever double-booked.
2. Viewers see availability changes without refreshing.
3. A driver can go from opening the app to a confirmed reservation in a few steps.

Measurable targets are in [REQUIREMENTS.md](REQUIREMENTS.md).

## Outside the first release (PROPOSED)

Native mobile apps, licence-plate recognition, gate or sensor hardware, dynamic pricing, and multiple languages. Payments are undecided (ADR-0011).

## Glossary

| Term | Meaning |
|---|---|
| Facility | A parking location containing slots |
| Slot | One bookable parking space in a facility |
| Reservation | A driver's claim on one slot for one time window. "Booking" is a synonym in conversation; code uses `reservation` |
| Time window | Half-open interval `[startAt, endAt)`: the end instant is not included |
| Hold | A short-lived reservation awaiting confirmation |
| Blocking reservation | One that prevents others from taking the slot for an overlapping window |
| Availability | Whether a slot is free for a given window. Derived from reservations, never stored as the source of truth |
