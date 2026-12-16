import { AppError } from '../../utils/AppError.js';
import { isAdmin } from '../guests/guestSession.service.js';
import { hasBlockingReservation, retireStaleHolds } from '../reservations/reservation.service.js';
import { SLOT_STATUS } from '../slots/slot.model.js';
import { getFacilityIdOfSlot, setSlotStatus, withSlotLock } from '../slots/slot.service.js';

/**
 * Takes a slot out of service or returns it, as docs/BOOKING_RULES.md §8 describes.
 *
 * @throws {AppError} NOT_FOUND, also when the caller is no longer an administrator;
 *   INVALID_STATE if the slot still has reservations; RETRY_LATER
 */
export async function changeSlotStatus({ slotId, status, adminId, clock, retryLimitMs }) {
  const facilityId = await getFacilityIdOfSlot(slotId);

  // Checked again inside the transaction: access may have ended since the request began.
  async function requirePermission(session) {
    if (await isAdmin(adminId, { now: clock(), session })) return;
    throw new AppError('NOT_FOUND', 404, 'That parking slot does not exist.');
  }

  await withSlotLock(
    { slotId, facilityId, requirePermission, clock, retryLimitMs },
    async ({ session, slot, now }) => {
      if (status === SLOT_STATUS.OUT_OF_SERVICE) {
        await retireStaleHolds({ slotId: slot.id, now, session });
        if (await hasBlockingReservation({ slotId: slot.id, session })) {
          throw new AppError(
            'INVALID_STATE',
            409,
            'This slot still has reservations, so it cannot be taken out of service.',
          );
        }
      }
      await setSlotStatus({ slotId: slot.id, status, session });
    },
  );
}
