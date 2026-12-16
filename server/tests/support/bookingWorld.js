import { randomUUID } from 'node:crypto';

import mongoose from 'mongoose';

import { createApp } from '../../src/app.js';
import { bookingPolicy } from '../../src/config/bookingPolicy.js';
import { connectDatabase } from '../../src/config/database.js';
import { createFacilityIfMissing } from '../../src/modules/facilities/facility.service.js';
import { Reservation } from '../../src/modules/reservations/reservation.model.js';
import { createReservationService } from '../../src/modules/reservations/reservation.service.js';
import { Slot } from '../../src/modules/slots/slot.model.js';
import { createMissingSlots } from '../../src/modules/slots/slot.service.js';
import { startReplicaSet } from './temporaryDatabase.js';
import { recordingLogger, testConfig } from './testConfig.js';

const START = new Date('2030-03-01T08:00:00Z');
const MINUTE_MS = 60_000;

export const ADMIN_ACCESS_KEY = 'test-access-key-with-enough-characters';

/** Checked input for a facility, as facility.schema.js would return it. */
export const facilityInput = (changes = {}) => ({
  name: 'Riverside Central Parking',
  status: 'ACTIVE',
  locality: 'Indiranagar',
  address: '12 Test Road, Bengaluru',
  pinCode: '560038',
  latitude: 12.9745,
  longitude: 77.6405,
  landmarks: ['CMH Road'],
  metro: { station: 'Indiranagar', distanceMeters: 500 },
  opensAtMinute: 0,
  closesAtMinute: 1440,
  category: 'COMMERCIAL',
  description: 'A test facility.',
  cover: 'COVERED',
  features: ['CCTV', 'LIFT'],
  rates: [
    { vehicleType: 'CAR', hourlyPaise: 4000, dailyPaise: 30000, monthlyPaise: 300000 },
    { vehicleType: 'TWO_WHEELER', hourlyPaise: 1500, dailyPaise: 10000, monthlyPaise: null },
  ],
  peak: null,
  evFeePaise: 5000,
  floors: [
    { level: 0, name: 'Ground floor' },
    { level: 1, name: 'First floor' },
    { level: 2, name: 'Second floor' },
  ],
  ...changes,
});

/** Three floors of 16 slots. G-07 is out of service, G-14 charges cars, G-16 is for two-wheelers. */
async function createTestFacility() {
  const { facilityId } = await createFacilityIfMissing(facilityInput());
  const slots = ['G', 'F1', 'F2'].flatMap((prefix, floor) =>
    Array.from({ length: 16 }, (_, index) => {
      const code = `${prefix}-${String(index + 1).padStart(2, '0')}`;
      return {
        floor,
        code,
        type: code === 'G-14' ? 'EV' : 'STANDARD',
        vehicleType: code === 'G-16' ? 'TWO_WHEELER' : 'CAR',
        status: code === 'G-07' ? 'OUT_OF_SERVICE' : 'ACTIVE',
      };
    }),
  );
  await createMissingSlots(facilityId, slots);
}

/** A real temporary database with one facility, and a clock that tests control. */
export async function startBookingWorld() {
  const database = await startReplicaSet();
  const config = { ...testConfig(database.uri), adminAccessKey: ADMIN_ACCESS_KEY };
  const { logger, lines } = recordingLogger();
  const connection = await connectDatabase({ config, logger });
  await createTestFacility();

  let now = START;
  const clock = () => now;

  return {
    app: createApp({ config, logger, isDatabaseReady: connection.isReady, clock }),
    service: createReservationService({ clock, policy: bookingPolicy }),
    /** The same service on another machine, whose clock differs by this much. */
    serviceWithSkew: (minutes) =>
      createReservationService({
        clock: () => new Date(now.getTime() + minutes * MINUTE_MS),
        policy: bookingPolicy,
      }),
    logLines: lines,
    advance(minutes) {
      now = new Date(now.getTime() + minutes * MINUTE_MS);
    },
    async reset() {
      now = START;
      await Reservation.deleteMany({});
    },
    async stop() {
      await connection.disconnect();
      await database.remove();
    },
  };
}

/** A window that starts this many minutes after the world's start. */
export function windowAt(fromMinutes, toMinutes) {
  return {
    startAt: new Date(START.getTime() + fromMinutes * MINUTE_MS),
    endAt: new Date(START.getTime() + toMinutes * MINUTE_MS),
  };
}

export async function slotIdOf(code) {
  const slot = await Slot.findOne({ code }).lean();
  return String(slot._id);
}

export async function versionOf(slotId) {
  return (await Slot.findById(slotId).lean()).reservationVersion;
}

export const newDriverId = () => String(new mongoose.Types.ObjectId());

export const requestFor = (slotId, window, driverId = newDriverId()) => ({
  driverId,
  idempotencyKey: randomUUID(),
  slotId,
  ...window,
});

/** INV-7: no two reservations stored as blocking overlap on one slot. */
export async function findOverlaps() {
  const blocking = await Reservation.find({ status: { $in: ['HELD', 'CONFIRMED'] } }).lean();
  return blocking.flatMap((a, index) =>
    blocking
      .slice(index + 1)
      .filter((b) => a.slotId.equals(b.slotId) && a.startAt < b.endAt && a.endAt > b.startAt)
      .map((b) => [a, b]),
  );
}
