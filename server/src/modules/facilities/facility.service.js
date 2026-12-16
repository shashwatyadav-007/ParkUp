import { AppError } from '../../utils/AppError.js';
import { summarizeSlots } from '../slots/slot.service.js';
import { Facility, FACILITY_STATUS } from './facility.model.js';

const { ACTIVE } = FACILITY_STATUS;
export const TIME_ZONE = 'Asia/Kolkata';

const notFound = () => new AppError('NOT_FOUND', 404, 'That parking facility does not exist.');

const toFloors = (floors) =>
  floors.map(({ level, name }) => ({ level, name })).sort((a, b) => a.level - b.level);

function toFacility(facility, slots) {
  const [longitude, latitude] = facility.location.coordinates;
  const { metro, peak } = facility;
  return {
    id: String(facility._id),
    name: facility.name,
    isDemo: facility.isDemo,
    status: facility.status,
    locality: facility.locality,
    address: facility.address,
    pinCode: facility.pinCode,
    latitude,
    longitude,
    landmarks: facility.landmarks,
    metro: metro && { station: metro.station, distanceMeters: metro.distanceMeters },
    timeZone: facility.timeZone,
    opensAtMinute: facility.opensAtMinute,
    closesAtMinute: facility.closesAtMinute,
    // Missing from facilities created before these existed.
    category: facility.category ?? 'OTHER',
    description: facility.description ?? '',
    cover: facility.cover,
    features: facility.features,
    rates: facility.rates.map(({ vehicleType, hourlyPaise, dailyPaise, monthlyPaise }) => ({
      vehicleType,
      hourlyPaise,
      dailyPaise,
      monthlyPaise: monthlyPaise ?? null,
    })),
    peak: peak && {
      startsAtMinute: peak.startsAtMinute,
      endsAtMinute: peak.endsAtMinute,
      extraPercent: peak.extraPercent,
    },
    evFeePaise: facility.evFeePaise,
    floors: toFloors(facility.floors),
    // Straight-line distance from the place that was asked about, not a route.
    distanceMeters:
      facility.distanceMeters === undefined ? null : Math.round(facility.distanceMeters),
    slotCount: slots?.total ?? 0,
    hasEvCharging: (slots?.evCharging ?? 0) > 0,
  };
}

/** Adds what is counted from slots, and leaves out everything internal. */
export async function withSlotCounts(facilities) {
  const summaries = await summarizeSlots(facilities.map(({ _id }) => _id));
  return facilities.map((facility) => toFacility(facility, summaries.get(String(facility._id))));
}

/** Lists the localities that have active facilities, with how many each has. */
export async function listLocalities() {
  const groups = await Facility.aggregate([
    { $match: { status: ACTIVE } },
    { $group: { _id: '$locality', facilityCount: { $sum: 1 } } },
    { $sort: { _id: 1 } },
  ]);
  return groups.map(({ _id, facilityCount }) => ({ name: _id, facilityCount }));
}

/** @throws {AppError} NOT_FOUND, also for a facility that is not active */
export async function getFacility(facilityId) {
  const facility = await Facility.findOne({ _id: facilityId, status: ACTIVE }).lean();
  if (!facility) throw notFound();
  return (await withSlotCounts([facility]))[0];
}

/** @throws {AppError} NOT_FOUND. Unlike getFacility, it also finds inactive ones. */
export async function getFacilityForAdmin(facilityId) {
  const known = { _id: facilityId, status: { $in: Object.values(FACILITY_STATUS) } };
  const facility = await Facility.findOne(known).lean();
  if (!facility) throw notFound();
  return toFacility(facility);
}

/** Returns what a booking needs, or null if the facility takes none. */
export async function findBookableFacility(facilityId, session) {
  const facility = await Facility.findOne({ _id: facilityId, status: ACTIVE })
    .session(session)
    .lean();
  return facility && toFacility(facility);
}

/** Returns names and places by ID, for showing reservations, whatever their status. */
export async function describeFacilities(facilityIds) {
  const facilities = await Facility.find({ _id: { $in: facilityIds } }).lean();
  return new Map(
    facilities.map((facility) => [
      String(facility._id),
      {
        id: String(facility._id),
        name: facility.name,
        address: facility.address,
        // Missing from facilities created before these existed.
        locality: facility.locality ?? null,
        pinCode: facility.pinCode ?? null,
        floors: toFloors(facility.floors),
      },
    ]),
  );
}

/** Turns checked input into the fields that are stored. */
export function toStoredFacility({ latitude, longitude, ...facility }) {
  const { name, locality, address, pinCode, landmarks, metro } = facility;
  return {
    ...facility,
    timeZone: TIME_ZONE,
    location: { type: 'Point', coordinates: [longitude, latitude] },
    searchText: [name, locality, address, pinCode, ...landmarks, metro?.station ?? '']
      .join(' ')
      .toLowerCase(),
  };
}

/**
 * Creates a facility unless one with this name exists, which is left as it is.
 *
 * @returns {Promise<{ facilityId: string, isNew: boolean }>}
 */
export async function createFacilityIfMissing(facility) {
  const createdAt = new Date();
  // `name` is set by the filter, and setting it twice would be a conflict.
  const { name, ...fields } = toStoredFacility(facility);
  const result = await Facility.updateOne(
    { name },
    { $setOnInsert: { ...fields, createdAt, updatedAt: createdAt } },
    // Mongoose would otherwise change `updatedAt` on one that exists.
    { upsert: true, timestamps: false, runValidators: true },
  );
  const { _id } = await Facility.findOne({ name }, { _id: 1 }).lean();
  return { facilityId: String(_id), isNew: result.upsertedCount === 1 };
}

const NAME_TAKEN = 11000;
/**
 * Gives a demonstration facility the details that did not exist when it was created. It
 * never replaces a value that is there, so an administrator's changes stay.
 */
export async function addMissingDetails(facilityId, { category, description, rates }) {
  const demo = { _id: facilityId, isDemo: true };
  const keepDates = { timestamps: false };
  await Facility.updateOne(
    { ...demo, category: { $exists: false } },
    { $set: { category, description } },
    keepDates,
  );
  for (const { vehicleType, monthlyPaise } of rates) {
    const rate = { vehicleType, monthlyPaise: { $exists: false } };
    await Facility.updateOne(
      { ...demo, rates: { $elemMatch: rate } },
      { $set: { 'rates.$.monthlyPaise': monthlyPaise } },
      keepDates,
    );
  }
}

async function refuseTakenName(operation) {
  try {
    return await operation();
  } catch (error) {
    if (error?.code !== NAME_TAKEN) throw error;
    throw new AppError('NAME_TAKEN', 409, 'Another facility already has this name.');
  }
}

/** Lists every facility for administrators, active or not. */
export async function listAllFacilities({ page, limit }) {
  // Facilities from before the Bengaluru data have no status, and cannot be edited.
  const known = { status: { $in: Object.values(FACILITY_STATUS) } };
  const total = await Facility.countDocuments(known);
  const facilities = await Facility.find(known)
    .sort({ name: 1 })
    .skip((page - 1) * limit)
    .limit(limit)
    .lean();
  return { facilities: await withSlotCounts(facilities), total };
}

/** @throws {AppError} NAME_TAKEN */
export async function createFacility(input) {
  const facility = await refuseTakenName(() => Facility.create(toStoredFacility(input)));
  return toFacility(facility.toObject());
}

/**
 * Replaces a facility's details. Existing bookings keep the price they were given.
 *
 * @throws {AppError} NOT_FOUND, NAME_TAKEN, or INVALID_STATE if slots would be left
 *   without their floor or rate
 */
export async function updateFacility(facilityId, input) {
  const { floors = [], vehicleTypes = [] } =
    (await summarizeSlots([facilityId])).get(facilityId) ?? {};
  const keepsFloors = floors.every((level) => input.floors.some((floor) => floor.level === level));
  const keepsRates = vehicleTypes.every((type) =>
    input.rates.some((rate) => rate.vehicleType === type),
  );
  if (!keepsFloors || !keepsRates) {
    throw new AppError(
      'INVALID_STATE',
      409,
      'A floor or vehicle type that still has slots cannot be removed.',
    );
  }
  const facility = await refuseTakenName(() =>
    Facility.findOneAndUpdate(
      { _id: facilityId, status: { $in: Object.values(FACILITY_STATUS) } },
      { $set: toStoredFacility(input) },
      { returnDocument: 'after', runValidators: true },
    ).lean(),
  );
  if (!facility) throw notFound();
  return (await withSlotCounts([facility]))[0];
}
