import { createHash, randomInt } from 'node:crypto';

import { AppError } from '../../utils/AppError.js';
import { describeFacilities, findBookableFacility } from '../facilities/facility.service.js';
import { isOpenDuring } from '../facilities/openingHours.js';
import { quote } from '../pricing/quote.js';
import { describeSlots, withSlotLock } from '../slots/slot.service.js';
import { getOwnVehicle } from '../vehicles/vehicle.service.js';
import { Reservation, RESERVATION_STATUS } from './reservation.model.js';

const { HELD, CONFIRMED, CANCELLED, EXPIRED } = RESERVATION_STATUS;
const DUPLICATE_KEY = 11000;
// Without characters that are easily confused when read aloud or typed.
const REFERENCE_CHARACTERS = '23456789ABCDEFGHJKMNPQRSTVWXYZ';

const newReference = () =>
  `PU-${Array.from({ length: 8 }, () => REFERENCE_CHARACTERS[randomInt(REFERENCE_CHARACTERS.length)]).join('')}`;

const notFound = () => new AppError('NOT_FOUND', 404, 'That reservation does not exist.');
const invalidState = () =>
  new AppError('INVALID_STATE', 409, 'This reservation can no longer be changed.');
const policyViolation = (message) => new AppError('BOOKING_POLICY_VIOLATION', 422, message);

// Windows are half-open, so one may start at the moment another ends.
const overlapping = ({ startAt, endAt }) => ({
  startAt: { $lt: endAt },
  endAt: { $gt: startAt },
});

const unavailable = (message) => new AppError('SLOT_UNAVAILABLE', 409, message);

/** Part of a transaction that holds the slot lock: ends holds whose time has passed. */
export async function retireStaleHolds({ slotId, now, session, window }) {
  await Reservation.updateMany(
    {
      slotId,
      status: HELD,
      holdExpiresAt: { $lte: now },
      ...(window && overlapping(window)),
    },
    { $set: { status: EXPIRED } },
    { session },
  );
}

/** Part of a transaction that holds the slot lock, after retireStaleHolds. */
export async function hasBlockingReservation({ slotId, session, window }) {
  const found = await Reservation.exists({
    slotId,
    status: { $in: [HELD, CONFIRMED] },
    ...(window && overlapping(window)),
  }).session(session);
  return found !== null;
}

const isStaleHold = ({ status, holdExpiresAt }, now) => status === HELD && holdExpiresAt <= now;

/**
 * Lists the slots of some facilities that cannot be booked for a window. Only for display:
 * the decision is made under the slot lock when someone reserves.
 *
 * @returns {Promise<Set<string>>} slot IDs
 */
export async function findReservedSlotIds({ facilityIds, startAt, endAt, now }) {
  const slotIds = await Reservation.distinct('slotId', {
    facilityId: { $in: facilityIds },
    ...overlapping({ startAt, endAt }),
    $or: [{ status: CONFIRMED }, { status: HELD, holdExpiresAt: { $gt: now } }],
  });
  return new Set(slotIds.map(String));
}

/**
 * Reservation operations, following docs/BOOKING_RULES.md §8. `clock` returns the
 * server's time; `policy` is config/bookingPolicy.js.
 */
export function createReservationService({ clock, policy }) {
  const lockSlot = (slotId, operation) =>
    withSlotLock({ slotId, clock, retryLimitMs: policy.retryLimitMs }, operation);

  function requirePermittedWindow({ startAt, endAt }, now) {
    const minutes = (ms) => ms / 60_000;
    const duration = endAt - startAt;
    if (startAt <= now) throw policyViolation('The start time must be in the future.');
    if (startAt - now > policy.maxAdvanceMs) {
      const days = minutes(policy.maxAdvanceMs) / 60 / 24;
      throw policyViolation(`You can book at most ${days} days ahead.`);
    }
    if (startAt % policy.stepMs !== 0 || endAt % policy.stepMs !== 0) {
      throw policyViolation(`Times must be in steps of ${minutes(policy.stepMs)} minutes.`);
    }
    if (duration < policy.minDurationMs) {
      throw policyViolation(`Book at least ${minutes(policy.minDurationMs)} minutes.`);
    }
    if (duration > policy.maxDurationMs) {
      throw policyViolation(`Book at most ${minutes(policy.maxDurationMs) / 60} hours.`);
    }
  }

  /** Checks everything about a booking but the competition for its slot, and prices it. */
  async function prepare({ session, slot, vehicleId, driverId, window }) {
    const facility = await findBookableFacility(slot.facilityId, session);
    if (!facility) throw unavailable('This facility takes no bookings at the moment.');
    if (!isOpenDuring(facility, window)) {
      throw policyViolation('The facility is not open for all of that time.');
    }
    let vehicle;
    if (vehicleId) {
      const { registration, type, model } = await getOwnVehicle({ driverId, vehicleId, session });
      if (type !== slot.vehicleType) {
        throw policyViolation('This slot is for another type of vehicle.');
      }
      vehicle = { registration, vehicleType: type, model };
    }
    const price = quote({ facility, slot, ...window });
    if (!price) throw unavailable('This facility has no price for this type of slot.');
    return { vehicle, price };
  }

  async function describe(reservations) {
    const now = clock();
    const facilities = await describeFacilities(reservations.map((each) => each.facilityId));
    const slots = await describeSlots(reservations.map((each) => each.slotId));
    return reservations.map((reservation) => {
      const { _id, status, startAt, endAt, holdExpiresAt, createdAt, cancelledAt } = reservation;
      const facility = facilities.get(String(reservation.facilityId));
      const slot = slots.get(String(reservation.slotId));
      const isStale = isStaleHold(reservation, now);
      return {
        id: String(_id),
        status: isStale ? EXPIRED : status,
        startAt,
        endAt,
        holdExpiresAt: status === HELD ? holdExpiresAt : null,
        createdAt,
        cancelledAt: cancelledAt ?? null,
        canConfirm: status === HELD && !isStale,
        canCancel: [HELD, CONFIRMED].includes(status) && !isStale && startAt > now,
        reference: reservation.reference ?? null,
        vehicle: reservation.vehicle
          ? {
              registration: reservation.vehicle.registration,
              type: reservation.vehicle.vehicleType,
              model: reservation.vehicle.model,
            }
          : null,
        price: reservation.price
          ? {
              currency: reservation.price.currency,
              lines: reservation.price.lines.map(({ kind, minutes, ratePaise, amountPaise }) => ({
                kind,
                minutes,
                ratePaise,
                amountPaise,
              })),
              totalPaise: reservation.price.totalPaise,
            }
          : null,
        facility: {
          id: facility.id,
          name: facility.name,
          address: facility.address,
          locality: facility.locality,
          pinCode: facility.pinCode,
        },
        slot: {
          id: String(reservation.slotId),
          code: slot.code,
          floorName: facility.floors.find(({ level }) => level === slot.floor)?.name ?? '',
        },
      };
    });
  }

  const describeOne = async (reservation) => (await describe([reservation]))[0];

  // The read before the transaction. It reveals and locks nothing for anyone else.
  async function findSlotIdOfOwn({ reservationId, driverId }) {
    const own = await Reservation.findOne({ _id: reservationId, driverId }, { slotId: 1 }).lean();
    if (!own) throw notFound();
    return own.slotId;
  }

  /**
   * Holds a slot for a driver until it is confirmed or the hold runs out.
   *
   * @returns {Promise<{ reservation: object, isNew: boolean }>} the original, with
   *   `isNew` false, if this request was already made with the same key
   * @throws {AppError} NOT_FOUND, SLOT_UNAVAILABLE, BOOKING_POLICY_VIOLATION,
   *   IDEMPOTENCY_MISMATCH or RETRY_LATER
   */
  async function reserve({ driverId, idempotencyKey, slotId, startAt, endAt, vehicleId }) {
    const window = { startAt, endAt };
    const requestHash = createHash('sha256')
      .update(
        [slotId, startAt.toISOString(), endAt.toISOString(), vehicleId]
          .filter(Boolean)
          .join('|')
          .toLowerCase(),
      )
      .digest('hex');

    const replay = (original) => {
      if (original.requestHash !== requestHash) {
        throw new AppError(
          'IDEMPOTENCY_MISMATCH',
          409,
          'This request key was already used for a different reservation.',
        );
      }
      return { reservation: original, isNew: false };
    };

    let result;
    try {
      result = await lockSlot(slotId, async ({ session, slot, now }) => {
        // Before any other check, or a repeat would be refused because of itself.
        const original = await Reservation.findOne({ driverId, idempotencyKey })
          .session(session)
          .lean();
        if (original) return replay(original);

        if (!slot.isActive) throw unavailable('This slot is out of service.');
        requirePermittedWindow(window, now);
        const { vehicle, price } = await prepare({ session, slot, vehicleId, driverId, window });

        // Retired, not ignored: a late confirmation must find nothing to confirm.
        await retireStaleHolds({ slotId: slot.id, now, session, window });
        if (await hasBlockingReservation({ slotId: slot.id, session, window })) {
          throw unavailable(
            'This slot has just been reserved for that time. Please choose another.',
          );
        }

        const [created] = await Reservation.create(
          [
            {
              slotId: slot.id,
              facilityId: slot.facilityId,
              driverId,
              startAt,
              endAt,
              status: HELD,
              holdExpiresAt: new Date(now.getTime() + policy.holdMs),
              idempotencyKey,
              requestHash,
              reference: newReference(),
              vehicle,
              price,
            },
          ],
          { session },
        );
        return { reservation: created.toObject(), isNew: true };
      });
    } catch (error) {
      // The same key was used at the same moment for another slot.
      if (error?.code !== DUPLICATE_KEY) throw error;
      const original = await Reservation.findOne({ driverId, idempotencyKey }).lean();
      if (!original) throw error;
      result = replay(original);
    }
    return { reservation: await describeOne(result.reservation), isNew: result.isNew };
  }

  /**
   * Confirms a driver's own hold. Repeating it is harmless.
   *
   * @throws {AppError} NOT_FOUND, HOLD_EXPIRED, INVALID_STATE or RETRY_LATER
   */
  async function confirm({ reservationId, driverId }) {
    const slotId = await findSlotIdOfOwn({ reservationId, driverId });
    const confirmed = await lockSlot(slotId, async ({ session, now }) => {
      const own = { _id: reservationId, driverId };
      const updated = await Reservation.findOneAndUpdate(
        { ...own, status: HELD, holdExpiresAt: { $gt: now } },
        { $set: { status: CONFIRMED } },
        { session, returnDocument: 'after' },
      ).lean();
      if (updated) return updated;

      const current = await Reservation.findOne(own).session(session).lean();
      if (!current) throw notFound();
      if (current.status === CONFIRMED) return current;
      if (current.status === EXPIRED || isStaleHold(current, now)) {
        throw new AppError(
          'HOLD_EXPIRED',
          409,
          'The time to confirm has run out. Please reserve the slot again.',
        );
      }
      throw invalidState();
    });
    return describeOne(confirmed);
  }

  /**
   * Cancels a driver's own reservation, up to its start. Repeating it is harmless.
   *
   * @throws {AppError} NOT_FOUND, BOOKING_POLICY_VIOLATION, INVALID_STATE or RETRY_LATER
   */
  async function cancel({ reservationId, driverId }) {
    const slotId = await findSlotIdOfOwn({ reservationId, driverId });
    const cancelled = await lockSlot(slotId, async ({ session, now }) => {
      const own = { _id: reservationId, driverId };
      const updated = await Reservation.findOneAndUpdate(
        { ...own, status: { $in: [HELD, CONFIRMED] }, startAt: { $gt: now } },
        { $set: { status: CANCELLED, cancelledAt: now, cancelledBy: driverId } },
        { session, returnDocument: 'after' },
      ).lean();
      if (updated) return updated;

      const current = await Reservation.findOne(own).session(session).lean();
      if (!current) throw notFound();
      if (current.status === CANCELLED) return current;
      if ([HELD, CONFIRMED].includes(current.status)) {
        throw policyViolation('A reservation cannot be cancelled once it has started.');
      }
      throw invalidState();
    });
    return describeOne(cancelled);
  }

  async function listWhere(filter, { page, limit }) {
    const total = await Reservation.countDocuments(filter);
    const reservations = await Reservation.find(filter)
      .sort({ startAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();
    return { reservations: await describe(reservations), total };
  }

  /**
   * Lists a driver's own reservations, latest start first. `view` is `upcoming` (live and
   * not over yet), `cancelled`, `past` (everything else) or undefined for all.
   */
  function list({ driverId, view, page, limit }) {
    const now = clock();
    const isLive = [{ status: CONFIRMED }, { status: HELD, holdExpiresAt: { $gt: now } }];
    const views = {
      upcoming: { endAt: { $gt: now }, $or: isLive },
      cancelled: { status: CANCELLED },
      past: { status: { $ne: CANCELLED }, $nor: [{ endAt: { $gt: now }, $or: isLive }] },
    };
    return listWhere({ driverId, ...(view && views[view]) }, { page, limit });
  }

  /** Lists every driver's reservations. Only for administrators. */
  function listForAdmin({ facilityId, reference, page, limit }) {
    const filter = { ...(facilityId && { facilityId }), ...(reference && { reference }) };
    return listWhere(filter, { page, limit });
  }

  /** Returns by facility ID how many slots are taken now, and how many bookings are ahead. */
  async function countByFacility() {
    const now = clock();
    const isLive = [{ status: CONFIRMED }, { status: HELD, holdExpiresAt: { $gt: now } }];
    const groups = await Reservation.aggregate([
      { $match: { endAt: { $gt: now }, $or: isLive } },
      {
        $group: {
          _id: '$facilityId',
          occupiedNow: { $sum: { $cond: [{ $lte: ['$startAt', now] }, 1, 0] } },
          upcoming: { $sum: { $cond: [{ $gt: ['$startAt', now] }, 1, 0] } },
        },
      },
    ]);
    return new Map(groups.map(({ _id, ...counts }) => [String(_id), counts]));
  }

  return { reserve, confirm, cancel, list, listForAdmin, countByFacility };
}
