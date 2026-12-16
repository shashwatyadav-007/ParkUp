import mongoose from 'mongoose';

import { AppError } from '../../utils/AppError.js';
import { runInTransaction } from '../../utils/transaction.js';
import { Slot, SLOT_STATUS } from './slot.model.js';

// Slots created before two-wheelers were supported have no vehicle type, and are for cars.
const vehicleTypeOf = (slot) => slot.vehicleType ?? 'CAR';

/** Lists a facility's slots, ordered by code. */
export async function listSlots(facilityId) {
  const slots = await Slot.find({ facilityId }).sort({ code: 1 }).lean();
  return slots.map((slot) => ({
    id: String(slot._id),
    floor: slot.floor,
    code: slot.code,
    type: slot.type,
    vehicleType: vehicleTypeOf(slot),
    isActive: slot.status === SLOT_STATUS.ACTIVE,
  }));
}

/** Returns by facility ID how many slots it has, and which floors and vehicle types they use. */
export async function summarizeSlots(facilityIds) {
  const groups = await Slot.aggregate([
    { $match: { facilityId: { $in: facilityIds.map((id) => new mongoose.Types.ObjectId(id)) } } },
    {
      $group: {
        _id: '$facilityId',
        total: { $sum: 1 },
        outOfService: { $sum: { $cond: [{ $eq: ['$status', SLOT_STATUS.OUT_OF_SERVICE] }, 1, 0] } },
        evCharging: {
          $sum: {
            $cond: [
              { $and: [{ $eq: ['$type', 'EV'] }, { $eq: ['$status', SLOT_STATUS.ACTIVE] }] },
              1,
              0,
            ],
          },
        },
        floors: { $addToSet: '$floor' },
        vehicleTypes: { $addToSet: { $ifNull: ['$vehicleType', 'CAR'] } },
      },
    },
  ]);
  return new Map(groups.map(({ _id, ...summary }) => [String(_id), summary]));
}

/** Finds facilities that have at least one usable slot of a type. */
export function findFacilityIdsWithSlotType(type) {
  return Slot.distinct('facilityId', { type, status: SLOT_STATUS.ACTIVE });
}

/** Returns by facility ID how many usable slots are not among `excludedSlotIds`. */
export async function countUsableSlots({ facilityIds, vehicleType, excludedSlotIds }) {
  const toObjectId = (id) => new mongoose.Types.ObjectId(id);
  const groups = await Slot.aggregate([
    {
      $match: {
        facilityId: { $in: facilityIds.map(toObjectId) },
        status: SLOT_STATUS.ACTIVE,
        _id: { $nin: [...excludedSlotIds].map(toObjectId) },
      },
    },
    { $set: { vehicleType: { $ifNull: ['$vehicleType', 'CAR'] } } },
    ...(vehicleType ? [{ $match: { vehicleType } }] : []),
    { $group: { _id: '$facilityId', count: { $sum: 1 } } },
  ]);
  return new Map(groups.map(({ _id, count }) => [String(_id), count]));
}

/** Returns slot codes and floors by slot ID, for showing reservations. */
export async function describeSlots(slotIds) {
  const slots = await Slot.find({ _id: { $in: slotIds } }, { code: 1, floor: 1 }).lean();
  return new Map(slots.map(({ _id, code, floor }) => [String(_id), { code, floor }]));
}

/**
 * The slot lock of ADR-0005: every change to a reservation's or a slot's status runs in
 * here. Raising `reservationVersion` makes competing operations on one slot conflict in
 * the database, so that they run one after the other.
 *
 * @param {(context: { session, slot, now: Date }) => Promise<T>} operation may run more
 *   than once. Pass `session` to every query, one at a time
 * For an operation that needs a permission that could be withdrawn, `requirePermission`
 * checks it inside the transaction, and `facilityId` must match the slot.
 *
 * @throws {AppError} NOT_FOUND, RETRY_LATER, or whatever `operation` throws
 * @template T
 * @returns {Promise<T>}
 */
export function withSlotLock(
  { slotId, facilityId, requirePermission, clock, retryLimitMs },
  operation,
) {
  return runInTransaction(
    async (session) => {
      await requirePermission?.(session);
      const slot = await Slot.findOneAndUpdate(
        { _id: slotId, ...(facilityId && { facilityId }) },
        { $inc: { reservationVersion: 1 } },
        { session, returnDocument: 'after' },
      ).lean();
      if (!slot) throw new AppError('NOT_FOUND', 404, 'That parking slot does not exist.');
      // Read after the lock, and again on every attempt: an earlier time may be stale.
      return operation({
        session,
        slot: {
          id: slot._id,
          facilityId: slot.facilityId,
          type: slot.type,
          vehicleType: vehicleTypeOf(slot),
          isActive: slot.status === SLOT_STATUS.ACTIVE,
        },
        now: clock(),
      });
    },
    { retryLimitMs },
  );
}

/** Part of a transaction that holds the slot lock. */
export async function setSlotStatus({ slotId, status, session }) {
  await Slot.updateOne({ _id: slotId }, { $set: { status } }, { session, runValidators: true });
}

/** @returns {Promise<string>} the facility a slot belongs to, which never changes */
export async function getFacilityIdOfSlot(slotId) {
  const slot = await Slot.findById(slotId, { facilityId: 1 }).lean();
  if (!slot) throw new AppError('NOT_FOUND', 404, 'That parking slot does not exist.');
  return String(slot.facilityId);
}

/**
 * Adds slots to a facility: all of them, or none.
 *
 * @throws {AppError} SLOT_CODE_TAKEN
 */
export async function addSlots({ facilityId, floor, type, vehicleType, codes, retryLimitMs }) {
  const status = SLOT_STATUS.ACTIVE;
  const slots = codes.map((code) => ({ facilityId, floor, code, type, vehicleType, status }));
  try {
    await runInTransaction((session) => Slot.insertMany(slots, { session }), { retryLimitMs });
  } catch (error) {
    if (error?.code !== 11000) throw error;
    throw new AppError('SLOT_CODE_TAKEN', 409, 'The facility already has a slot with this code.');
  }
}

/**
 * Creates the slots that do not exist yet, and leaves the others exactly as they are.
 * It needs no slot lock: a slot that does not exist cannot have a reservation.
 *
 * @returns {Promise<number>} how many were created
 */
export async function createMissingSlots(facilityId, slots) {
  const createdAt = new Date();
  const result = await Slot.bulkWrite(
    slots.map(({ floor, code, type, vehicleType, status }) => ({
      updateOne: {
        filter: { facilityId, code },
        update: {
          $setOnInsert: {
            floor,
            type,
            vehicleType,
            status,
            reservationVersion: 0,
            createdAt,
            updatedAt: createdAt,
          },
        },
        // Mongoose would otherwise change `updatedAt` on slots that exist.
        timestamps: false,
        upsert: true,
      },
    })),
  );
  return result.upsertedCount;
}
