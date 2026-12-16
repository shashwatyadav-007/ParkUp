import { findReservedSlotIds } from '../reservations/reservation.service.js';
import { listSlots } from '../slots/slot.service.js';
import { getFacility } from './facility.service.js';

function availabilityOf(slot, reservedSlotIds) {
  if (!slot.isActive) return 'UNAVAILABLE';
  return reservedSlotIds.has(slot.id) ? 'RESERVED' : 'AVAILABLE';
}

/**
 * Shows every slot of a facility, by floor, for a time window.
 *
 * @throws {AppError} NOT_FOUND
 */
export async function getAvailability({ facilityId, startAt, endAt, now }) {
  const facility = await getFacility(facilityId);
  const slots = await listSlots(facilityId);
  const reservedSlotIds = await findReservedSlotIds({
    facilityIds: [facilityId],
    startAt,
    endAt,
    now,
  });
  return {
    facilityId,
    startAt,
    endAt,
    floors: facility.floors.map((floor) => ({
      ...floor,
      slots: slots
        .filter((slot) => slot.floor === floor.level)
        .map((slot) => ({
          id: slot.id,
          code: slot.code,
          type: slot.type,
          vehicleType: slot.vehicleType,
          availability: availabilityOf(slot, reservedSlotIds),
        })),
    })),
  };
}
