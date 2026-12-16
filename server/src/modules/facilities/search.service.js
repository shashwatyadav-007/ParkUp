import { findReservedSlotIds } from '../reservations/reservation.service.js';
import { countUsableSlots, findFacilityIdsWithSlotType } from '../slots/slot.service.js';
import { Facility, FACILITY_STATUS } from './facility.model.js';
import { withSlotCounts } from './facility.service.js';
import { isOpenDuring } from './openingHours.js';

const DAY_MINUTES = 24 * 60;

function toMatch(search, requiredIds) {
  const { q, locality, vehicleType, cover, features, openAtMinute, isOpen24Hours } = search;
  const { category, plan, minHourlyPaise, maxHourlyPaise } = search;
  const conditions = [{ status: FACILITY_STATUS.ACTIVE }];
  // Every word must occur somewhere. Escaped, so that it is only ever plain text.
  for (const word of (q ?? '').toLowerCase().split(/\s+/).filter(Boolean)) {
    conditions.push({ searchText: { $regex: RegExp.escape(word) } });
  }
  if (locality) conditions.push({ locality });
  if (cover) conditions.push({ cover });
  if (features) conditions.push({ features: { $all: features } });
  for (const ids of requiredIds) conditions.push({ _id: { $in: ids } });
  if (category) conditions.push({ category });
  if (isOpen24Hours) conditions.push({ opensAtMinute: 0, closesAtMinute: DAY_MINUTES });
  if (openAtMinute !== undefined) {
    conditions.push({
      opensAtMinute: { $lte: openAtMinute },
      closesAtMinute: { $gt: openAtMinute },
    });
  }
  const rate = {
    ...(vehicleType && { vehicleType }),
    ...(plan === 'MONTHLY' && { monthlyPaise: { $type: 'number' } }),
    ...((minHourlyPaise !== undefined || maxHourlyPaise !== undefined) && {
      hourlyPaise: {
        ...(minHourlyPaise !== undefined && { $gte: minHourlyPaise }),
        ...(maxHourlyPaise !== undefined && { $lte: maxHourlyPaise }),
      },
    }),
  };
  if (Object.keys(rate).length > 0) conditions.push({ rates: { $elemMatch: rate } });
  return { $and: conditions };
}

const byNumber = (key, direction) => (a, b) =>
  direction * (key(a) - key(b)) || a.name.localeCompare(b.name);

const orders = {
  name: (a, b) => a.name.localeCompare(b.name),
  price: byNumber(({ price }) => price, 1),
  priceDescending: byNumber(({ price }) => price, -1),
  distance: byNumber(({ distanceMeters }) => distanceMeters, 1),
  availability: byNumber(({ freeSlotCount }) => freeSlotCount, -1),
};

/** The rate that a search compares: for its vehicle type, or the lowest of all. */
function comparablePrice({ rates }, { vehicleType, plan }) {
  const prices = rates
    .filter((rate) => !vehicleType || rate.vehicleType === vehicleType)
    .map((rate) => (plan === 'MONTHLY' ? rate.monthlyPaise : rate.hourlyPaise))
    .filter((price) => typeof price === 'number');
  return Math.min(...prices);
}

async function countFreeSlots(facilities, { vehicleType, startAt, endAt }, now) {
  const open = facilities.filter((facility) => isOpenDuring(facility, { startAt, endAt }));
  const facilityIds = open.map(({ _id }) => _id);
  const excludedSlotIds = await findReservedSlotIds({ facilityIds, startAt, endAt, now });
  return countUsableSlots({ facilityIds, vehicleType, excludedSlotIds });
}

/**
 * Finds active facilities. `search` is the result of searchQuery in facility.schema.js.
 * With a time window, each has `freeSlotCount` for it; otherwise that is null.
 *
 * Everything that matches is read before a page is cut out, because neither price nor
 * availability is stored. That suits one city's facilities, not tens of thousands.
 */
export async function searchFacilities(search, now) {
  const { latitude, longitude, maxDistanceMeters, startAt, page, limit } = search;
  const requiredIds = [];
  if (search.hasEvCharging) requiredIds.push(await findFacilityIdsWithSlotType('EV'));
  if (search.hasAccessibleSlots) {
    requiredIds.push(await findFacilityIdsWithSlotType('ACCESSIBLE'));
  }
  const query = toMatch(search, requiredIds);
  const near = { type: 'Point', coordinates: [longitude, latitude] };
  const found = await Facility.aggregate([
    latitude === undefined
      ? { $match: query }
      : {
          $geoNear: {
            near,
            distanceField: 'distanceMeters',
            key: 'location',
            query,
            ...(maxDistanceMeters !== undefined && { maxDistance: maxDistanceMeters }),
          },
        },
  ]);

  const free = startAt ? await countFreeSlots(found, search, now) : undefined;
  const matches = found
    .map((facility) => ({
      ...facility,
      price: comparablePrice(facility, search),
      freeSlotCount: free ? (free.get(String(facility._id)) ?? 0) : null,
    }))
    .filter(({ freeSlotCount }) => !search.isAvailable || freeSlotCount > 0)
    .sort(orders[search.sort]);
  const shown = matches.slice((page - 1) * limit, page * limit);
  const facilities = await withSlotCounts(shown);
  return {
    facilities: facilities.map((facility, index) => ({
      ...facility,
      freeSlotCount: shown[index].freeSlotCount,
    })),
    total: matches.length,
  };
}
