import { randomUUID } from 'node:crypto';

import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { seedDemoData } from '../../src/modules/demo/demoData.js';
import { Enquiry } from '../../src/modules/enquiries/enquiry.model.js';
import { Facility } from '../../src/modules/facilities/facility.model.js';
import { Reservation } from '../../src/modules/reservations/reservation.model.js';
import { Slot } from '../../src/modules/slots/slot.model.js';
import { Vehicle } from '../../src/modules/vehicles/vehicle.model.js';
import {
  ADMIN_ACCESS_KEY,
  facilityInput,
  slotIdOf,
  startBookingWorld,
  versionOf,
  windowAt,
} from '../support/bookingWorld.js';

const UNKNOWN_ID = 'f'.repeat(24);
const CAR = { registration: 'ka 01-ab 1234', type: 'CAR', model: 'Tata Nexon' };
const SCOOTER = { registration: 'KA05MN4321', type: 'TWO_WHEELER', model: 'Ather 450' };

let world;

beforeAll(async () => {
  world = await startBookingWorld();
});
beforeEach(async () => {
  await world.reset();
  await Vehicle.deleteMany({});
  await Enquiry.deleteMany({});
});
afterAll(() => world?.stop());

async function newUser() {
  const agent = request.agent(world.app);
  await agent.post('/api/v1/session').expect(204);
  const call = (method, path, body) => {
    const sent = agent[method](`/api/v1${path}`);
    return body === undefined ? sent : sent.send(body);
  };
  return {
    call,
    reserve: (body) => call('post', '/reservations', body).set('Idempotency-Key', randomUUID()),
  };
}

async function newAdmin() {
  const user = await newUser();
  await user.call('post', '/admin/session', { accessKey: ADMIN_ACCESS_KEY }).expect(204);
  return user;
}

describe('demonstration data and search', () => {
  const search = async (query = {}) => {
    const { body } = await request(world.app)
      .get('/api/v1/facilities')
      .query({ limit: 100, ...query })
      .expect(200);
    return body.data.filter(({ isDemo }) => isDemo);
  };
  const localities = (facilities) => facilities.map(({ locality }) => locality).sort();

  beforeAll(async () => {
    await seedDemoData();
  });
  afterAll(async () => {
    const demo = await Facility.distinct('_id', { isDemo: true });
    await Slot.deleteMany({ facilityId: { $in: demo } });
    await Facility.deleteMany({ isDemo: true });
  });

  it('covers the twelve localities, labelled as demonstration data', async () => {
    const all = await search();
    expect(localities(all)).toEqual([
      'Bellandur',
      'Electronic City',
      'HSR Layout',
      'Hebbal',
      'Indiranagar',
      'Jayanagar',
      'Koramangala',
      'MG Road',
      'Majestic',
      'Marathahalli',
      'Whitefield',
      'Yeshwanthpur',
    ]);
    for (const facility of all) {
      expect(facility.name).toMatch(/Demo/);
      expect(facility.address).toMatch(/Demonstration site/);
      expect(facility.pinCode).toMatch(/^560\d{3}$/);
      expect(facility.slotCount).toBeGreaterThan(0);
    }
  });

  it('can be created again without duplicates or changes', async () => {
    const read = async () => [
      await Facility.find().sort({ _id: 1 }).lean(),
      await Slot.find().sort({ _id: 1 }).lean(),
    ];
    const before = await read();
    expect(await seedDemoData()).toEqual({ facilitiesCreated: 0, slotsCreated: 0 });
    expect(await read()).toEqual(before);
  });

  it.each([
    ['locality', { q: 'koramangala' }, ['Koramangala']],
    ['landmark and case', { q: 'CUBBON park' }, ['MG Road']],
    ['PIN code', { q: '560100' }, ['Electronic City']],
    ['exact locality', { locality: 'Hebbal' }, ['Hebbal']],
    ['nothing that exists', { q: 'zzz' }, []],
    ['plain text, not a pattern', { q: '.*' }, []],
    [
      'open parking',
      { cover: 'OPEN' },
      ['Electronic City', 'Hebbal', 'Jayanagar', 'Marathahalli', 'Yeshwanthpur'],
    ],
    [
      'price',
      { vehicleType: 'CAR', maxHourlyPaise: 3000 },
      ['Electronic City', 'Hebbal', 'Jayanagar', 'Yeshwanthpur'],
    ],
    [
      'price range',
      { vehicleType: 'CAR', minHourlyPaise: 6000, maxHourlyPaise: 8000 },
      ['Indiranagar', 'MG Road'],
    ],
    [
      'all-day opening',
      { isOpen24Hours: true },
      ['Electronic City', 'HSR Layout', 'Majestic', 'Whitefield', 'Yeshwanthpur'],
    ],
    [
      'opening at 05:30',
      { openAtMinute: 330 },
      ['Electronic City', 'HSR Layout', 'Hebbal', 'Majestic', 'Whitefield', 'Yeshwanthpur'],
    ],
    ['several features', { features: 'LIFT,ACCESSIBLE_TOILET' }, ['MG Road', 'Whitefield']],
    ['filters together', { hasEvCharging: true, cover: 'OPEN' }, ['Electronic City']],
    ['vehicle', { vehicleType: 'TRUCK' }, ['Yeshwanthpur']],
    ['category', { category: 'RAILWAY_STATION' }, ['Majestic', 'Yeshwanthpur']],
    ['monthly parking', { plan: 'MONTHLY', category: 'SHOPPING' }, []],
    ['monthly parking for a vehicle', { plan: 'MONTHLY', vehicleType: 'VAN' }, ['Yeshwanthpur']],
    ['accessible slots', { hasAccessibleSlots: true, category: 'RESIDENTIAL' }, ['HSR Layout']],
    [
      'greatest distance',
      { latitude: 12.9755, longitude: 77.6068, maxDistanceMeters: 4000 },
      ['Indiranagar', 'MG Road', 'Majestic'],
    ],
  ])('finds by %s', async (_case, query, expected) => {
    expect(localities(await search(query))).toEqual(expected);
  });

  it('finds EV charging by the slots that really exist', async () => {
    const before = localities(await search({ hasEvCharging: true }));
    expect(before).toContain('Koramangala');
    expect(before).not.toContain('Hebbal');
    const { _id } = await Facility.findOne({ locality: 'Koramangala' }).lean();
    const filter = { facilityId: _id, type: 'EV' };
    await Slot.updateMany(filter, { $set: { status: 'OUT_OF_SERVICE' } });
    expect(localities(await search({ hasEvCharging: true }))).not.toContain('Koramangala');
    await Slot.updateMany(filter, { $set: { status: 'ACTIVE' } });
  });

  it('sorts by price for the chosen vehicle', async () => {
    const prices = (await search({ sort: 'price', vehicleType: 'TWO_WHEELER' })).map(
      ({ rates }) => rates.find(({ vehicleType }) => vehicleType === 'TWO_WHEELER').hourlyPaise,
    );
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
    expect(new Set(prices).size).toBeGreaterThan(1);
    const [first] = await search({ sort: 'priceDescending', vehicleType: 'CAR' });
    expect(first.locality).toBe('MG Road');
  });

  it('sorts by straight-line distance, and gives it', async () => {
    const found = await search({ sort: 'distance', latitude: 12.9755, longitude: 77.6068 });
    expect(found[0].locality).toBe('MG Road');
    expect(found[0].distanceMeters).toBeLessThan(500);
    expect(found.at(-1).distanceMeters).toBeGreaterThan(10_000);
    expect((await search())[0].distanceMeters).toBeNull();
  });

  it.each([
    ['distance without a place', { sort: 'distance' }],
    ['half a place', { latitude: 12.97 }],
    ['a greatest distance from nowhere', { maxDistanceMeters: 1000 }],
    ['availability without a time', { isAvailable: true }],
    ['half a time', { startAt: '2030-03-01T09:00:00Z' }],
    ['a place far from Bengaluru', { latitude: 28.6, longitude: 77.2 }],
    ['an unknown feature', { features: 'HELIPAD' }],
    ['an operator', { 'q[$ne]': 'x' }],
  ])('refuses %s', async (_case, query) => {
    await request(world.app).get('/api/v1/facilities').query(query).expect(400);
  });

  it('counts free slots for a time, by vehicle, bookings and opening hours', async () => {
    const at = (hour) => `2030-03-02T${hour}:00:00+05:30`;
    const window = { startAt: at('10'), endAt: at('12') };
    const free = async (query) =>
      Object.fromEntries((await search(query)).map((each) => [each.locality, each.freeSlotCount]));
    const before = await free({ ...window, vehicleType: 'CAR' });
    expect(before).toMatchObject({ Hebbal: 9, Majestic: 18 });

    const { _id: facilityId } = await Facility.findOne({ locality: 'Hebbal' }).lean();
    const { _id: slotId } = await Slot.findOne({ facilityId, code: 'C1-01' }).lean();
    const user = await newUser();
    await user.reserve({ slotId: String(slotId), ...window }).expect(201);
    expect((await free({ ...window, vehicleType: 'CAR' })).Hebbal).toBe(8);
    expect((await free({ ...window, vehicleType: 'TWO_WHEELER' })).Hebbal).toBe(6);

    const night = { startAt: at('02'), endAt: at('04'), isAvailable: true };
    const open = await search({ ...night, sort: 'availability', vehicleType: 'CAR' });
    expect(localities(open)).toEqual([
      'Electronic City',
      'HSR Layout',
      'Majestic',
      'Whitefield',
      'Yeshwanthpur',
    ]);
    const counts = open.map(({ freeSlotCount }) => freeSlotCount);
    expect(counts).toEqual([...counts].sort((a, b) => b - a));
  });

  it('adds details that an older demonstration facility lacks, and keeps the others', async () => {
    const hebbal = { locality: 'Hebbal' };
    const before = await Facility.findOne(hebbal).lean();
    await Facility.collection.updateOne(hebbal, {
      $unset: { category: '', description: '', 'rates.0.monthlyPaise': '' },
      $set: { 'rates.1.monthlyPaise': 12_300 },
    });
    await seedDemoData();
    const after = await Facility.findOne(hebbal).lean();
    expect(after.rates[1].monthlyPaise).toBe(12_300);
    after.rates[1].monthlyPaise = before.rates[1].monthlyPaise;
    expect(after).toEqual(before);
    await Facility.collection.replaceOne(hebbal, before);
  });

  it('lists localities with their number of facilities', async () => {
    const { body } = await request(world.app).get('/api/v1/localities').expect(200);
    expect(body.data).toContainEqual({ name: 'Whitefield', facilityCount: 1 });
    expect(body.data).toContainEqual({ name: 'Indiranagar', facilityCount: 2 });
  });
});

describe('vehicles', () => {
  it('saves a vehicle with its number in one form, and refuses it twice', async () => {
    const user = await newUser();
    const { body } = await user.call('post', '/vehicles', CAR).expect(201);
    expect(body.data).toEqual({ ...CAR, id: expect.any(String), registration: 'KA01AB1234' });
    const again = await user
      .call('post', '/vehicles', { ...CAR, registration: 'KA01AB1234' })
      .expect(409);
    expect(again.body.error.code).toBe('VEHICLE_EXISTS');
    expect((await user.call('get', '/vehicles').expect(200)).body.data).toHaveLength(1);
  });

  it.each([
    ['registration', { registration: 'HELLO' }],
    ['registration', { registration: { $ne: null } }],
    ['type', { type: 'AEROPLANE' }],
    ['model', { model: '  ' }],
    ['driverId', { driverId: UNKNOWN_ID }],
  ])('refuses an invalid %s', async (field, change) => {
    const user = await newUser();
    const { body } = await user.call('post', '/vehicles', { ...CAR, ...change }).expect(400);
    expect(body.error.details.map((detail) => detail.field)).toEqual([field]);
  });

  it('accepts the Bharat series', async () => {
    const user = await newUser();
    await user.call('post', '/vehicles', { ...CAR, registration: '22 BH 1234 AA' }).expect(201);
  });

  it('keeps each driver’s vehicles to themselves', async () => {
    const [owner, stranger] = [await newUser(), await newUser()];
    const { id } = (await owner.call('post', '/vehicles', CAR).expect(201)).body.data;
    expect((await stranger.call('get', '/vehicles')).body.data).toEqual([]);
    await stranger.call('delete', `/vehicles/${id}`).expect(404);
    const slotId = await slotIdOf('G-03');
    await stranger.reserve({ slotId, vehicleId: id, ...windowAt(60, 120) }).expect(404);
    expect(await Reservation.countDocuments()).toBe(0);
    await owner.call('delete', `/vehicles/${id}`).expect(204);
  });
});

describe('booking with a vehicle and a price', () => {
  it('keeps the vehicle, price and reference as they were when booked', async () => {
    const user = await newUser();
    const slotId = await slotIdOf('G-14');
    const facility = await Facility.findOne({ isDemo: false }).lean();
    const { id: vehicleId } = (await user.call('post', '/vehicles', CAR)).body.data;
    const window = windowAt(60, 180);
    const quoted = await request(world.app)
      .get(`/api/v1/facilities/${facility._id}/quote`)
      .query({
        slotId,
        startAt: window.startAt.toISOString(),
        endAt: window.endAt.toISOString(),
      })
      .expect(200);
    const { isOpen, ...price } = quoted.body.data;
    expect(isOpen).toBe(true);
    expect(price.totalPaise).toBe(4000 * 2 + 5000);

    const { data } = (await user.reserve({ slotId, vehicleId, ...window }).expect(201)).body;
    expect(data.price).toEqual(price);
    expect(data.reference).toMatch(/^PU-[2-9A-HJKMNP-TV-Z]{8}$/);
    expect(data.vehicle).toEqual({ ...CAR, registration: 'KA01AB1234' });

    await user.call('delete', `/vehicles/${vehicleId}`).expect(204);
    await Facility.updateOne({ _id: facility._id }, { $set: { 'rates.0.hourlyPaise': 9900 } });
    const listed = (await user.call('get', '/reservations')).body.data[0];
    await Facility.updateOne({ _id: facility._id }, { $set: { 'rates.0.hourlyPaise': 4000 } });
    expect(listed).toMatchObject({ price, vehicle: data.vehicle, reference: data.reference });
  });

  it('refuses a vehicle of the wrong type', async () => {
    const user = await newUser();
    const { id: vehicleId } = (await user.call('post', '/vehicles', SCOOTER)).body.data;
    const window = windowAt(60, 120);
    const wrong = { slotId: await slotIdOf('G-03'), vehicleId, ...window };
    const { body } = await user.reserve(wrong).expect(422);
    expect(body.error.code).toBe('BOOKING_POLICY_VIOLATION');
    await user.reserve({ ...wrong, slotId: await slotIdOf('G-16') }).expect(201);
  });

  it('refuses times outside the opening hours, and facilities that are closed', async () => {
    const user = await newUser();
    const body = { slotId: await slotIdOf('G-03'), ...windowAt(60, 120) };
    const change = (fields) => Facility.updateOne({ isDemo: false }, { $set: fields });
    // The booking is from 14:30 to 15:30 in Bengaluru.
    await change({ opensAtMinute: 15 * 60 });
    await user.reserve(body).expect(422);
    await change({ opensAtMinute: 14 * 60 + 30 });
    await user.reserve(body).expect(201);
    await change({ opensAtMinute: 0, status: 'INACTIVE' });
    expect(
      (await user.reserve({ ...body, ...windowAt(180, 240) }).expect(409)).body.error.code,
    ).toBe('SLOT_UNAVAILABLE');
    await change({ status: 'ACTIVE' });
  });

  it('still shows and cancels reservations made before these details existed', async () => {
    const user = await newUser();
    const { id } = (await user.reserve({ slotId: await slotIdOf('G-03'), ...windowAt(60, 120) }))
      .body.data;
    await Reservation.updateOne({ _id: id }, { $unset: { reference: 1, vehicle: 1, price: 1 } });
    const listed = (await user.call('get', '/reservations').expect(200)).body.data[0];
    expect(listed).toMatchObject({ id, reference: null, vehicle: null, price: null });
    await user.call('post', `/reservations/${id}/confirm`).expect(200);
    await user.call('post', `/reservations/${id}/cancel`).expect(200);
  });

  it('separates upcoming, past and cancelled bookings', async () => {
    const user = await newUser();
    const slotId = await slotIdOf('G-03');
    const book = async (from, to, ...actions) => {
      const { id } = (await user.reserve({ slotId, ...windowAt(from, to) }).expect(201)).body.data;
      for (const action of actions) {
        await user.call('post', `/reservations/${id}/${action}`).expect(200);
      }
      return id;
    };
    const past = await book(60, 120, 'confirm');
    const cancelled = await book(300, 360, 'cancel');
    const expired = await book(420, 480);
    const upcoming = await book(540, 600, 'confirm');
    world.advance(121);
    const idsIn = async (view) =>
      (await user.call('get', `/reservations?view=${view}`).expect(200)).body.data.map(
        ({ id }) => id,
      );
    expect(await idsIn('upcoming')).toEqual([upcoming]);
    expect(await idsIn('cancelled')).toEqual([cancelled]);
    expect(await idsIn('past')).toEqual([expired, past]);
    await user.call('get', '/reservations?view=all').expect(400);
  });
});

describe('enquiries', () => {
  const enquiry = {
    topic: 'OWNER',
    name: 'Asha',
    email: 'asha@example.com',
    phone: '+91 98765-43210',
    message: 'I have 20 spaces.',
  };

  it('stores a message, which an administrator can read and close', async () => {
    const [user, admin] = [await newUser(), await newAdmin()];
    await user.call('post', '/enquiries', enquiry).expect(204);
    const [found] = (await admin.call('get', '/admin/enquiries?status=NEW').expect(200)).body.data;
    expect(found).toMatchObject({ ...enquiry, phone: '+919876543210', status: 'NEW' });
    expect(found).not.toHaveProperty('driverId');
    await admin.call('patch', `/admin/enquiries/${found.id}`, { status: 'CLOSED' }).expect(204);
    expect((await admin.call('get', '/admin/enquiries?status=NEW')).body.data).toEqual([]);
    expect(JSON.stringify(world.logLines)).not.toContain('asha@example.com');
  });

  it.each([
    ['topic', { topic: 'SPAM' }],
    ['email', { email: 'nobody' }],
    ['phone', { phone: '12345' }],
    ['message', { message: ' ' }],
    ['status', { status: 'CLOSED' }],
  ])('refuses an invalid %s', async (field, change) => {
    const user = await newUser();
    const { body } = await user.call('post', '/enquiries', { ...enquiry, ...change }).expect(400);
    expect(body.error.details.map((detail) => detail.field)).toEqual([field]);
  });

  it('accepts only a few messages a day from one visitor', async () => {
    const user = await newUser();
    for (let sent = 0; sent < 5; sent += 1) {
      await user.call('post', '/enquiries', enquiry).expect(204);
    }
    const { body } = await user.call('post', '/enquiries', enquiry).expect(429);
    expect(body.error.code).toBe('RATE_LIMITED');
  });
});

describe('administration', () => {
  const adminCalls = [
    ['get', '/admin/facilities'],
    ['post', '/admin/facilities', {}],
    ['put', `/admin/facilities/${UNKNOWN_ID}`, {}],
    ['get', `/admin/facilities/${UNKNOWN_ID}/slots`],
    ['post', `/admin/facilities/${UNKNOWN_ID}/slots`, {}],
    ['patch', `/admin/slots/${UNKNOWN_ID}`, {}],
    ['get', '/admin/bookings'],
    ['get', '/admin/occupancy'],
    ['get', '/admin/enquiries'],
    ['patch', `/admin/enquiries/${UNKNOWN_ID}`, {}],
  ];

  it('refuses everyone who is not an administrator, on every route', async () => {
    const user = await newUser();
    await user.call('post', '/admin/session', { accessKey: 'wrong' }).expect(403);
    for (const [method, path, body] of adminCalls) {
      await request(world.app)[method](`/api/v1${path}`).send(body).expect(401);
      expect((await user.call(method, path, body).expect(403)).body.error.code).toBe('FORBIDDEN');
    }
    expect((await user.call('get', '/admin/session')).body.data).toEqual({ isAdmin: false });
  });

  it('ends access after signing out, and after eight hours', async () => {
    const [first, second] = [await newAdmin(), await newAdmin()];
    await first.call('get', '/admin/occupancy').expect(200);
    await first.call('delete', '/admin/session').expect(204);
    await first.call('get', '/admin/occupancy').expect(403);
    world.advance(8 * 60 + 1);
    await second.call('get', '/admin/occupancy').expect(403);
    expect(JSON.stringify(world.logLines)).not.toContain(ADMIN_ACCESS_KEY);
  });

  it('creates a facility with slots that can then be found and booked', async () => {
    const [admin, user] = [await newAdmin(), await newUser()];
    const input = facilityInput({ name: 'Admin Test Parking', locality: 'Jayanagar' });
    const { id } = (await admin.call('post', '/admin/facilities', input).expect(201)).body.data;
    await admin.call('post', '/admin/facilities', input).expect(409);
    const slots = { floor: 1, type: 'STANDARD', vehicleType: 'CAR', codes: ['X-1', 'X-2'] };
    await admin.call('post', `/admin/facilities/${id}/slots`, slots).expect(201);
    const repeated = { ...slots, codes: ['X-3', 'X-2'] };
    await admin.call('post', `/admin/facilities/${id}/slots`, repeated).expect(409);
    expect(await Slot.countDocuments({ facilityId: id })).toBe(2);
    await admin.call('post', `/admin/facilities/${id}/slots`, { ...slots, floor: 9 }).expect(404);

    const found = await user.call('get', '/facilities?q=admin%20test').expect(200);
    expect(found.body.data.map((facility) => facility.id)).toEqual([id]);
    await user.reserve({ slotId: await slotIdOf('X-1'), ...windowAt(60, 120) }).expect(201);

    const changed = { ...input, opensAtMinute: 360, rates: [input.rates[0]] };
    const updated = await admin.call('put', `/admin/facilities/${id}`, changed).expect(200);
    expect(updated.body.data).toMatchObject({ opensAtMinute: 360, slotCount: 2 });
    const withoutFloor = { ...input, floors: [input.floors[0]] };
    await admin.call('put', `/admin/facilities/${id}`, withoutFloor).expect(409);
    await admin.call('put', `/admin/facilities/${id}`, { ...input, pinCode: '110001' }).expect(400);

    await admin
      .call('put', `/admin/facilities/${id}`, { ...input, status: 'INACTIVE' })
      .expect(200);
    await user.call('get', `/facilities/${id}`).expect(404);
    expect((await admin.call('get', '/admin/facilities')).body.data).toHaveLength(2);
    await Slot.deleteMany({ facilityId: id });
    await Facility.deleteOne({ _id: id });
  });

  it('takes a slot out of service only when nothing is booked on it', async () => {
    const [admin, user] = [await newAdmin(), await newUser()];
    const slotId = await slotIdOf('G-05');
    const change = (status) => admin.call('patch', `/admin/slots/${slotId}`, { status });
    const { id } = (await user.reserve({ slotId, ...windowAt(60, 120) }).expect(201)).body.data;
    const version = await versionOf(slotId);
    expect((await change('OUT_OF_SERVICE').expect(409)).body.error.code).toBe('INVALID_STATE');
    expect(await versionOf(slotId)).toBe(version);

    await user.call('post', `/reservations/${id}/cancel`).expect(200);
    await change('OUT_OF_SERVICE').expect(200);
    expect(await versionOf(slotId)).toBe(version + 2);
    await user.reserve({ slotId, ...windowAt(60, 120) }).expect(409);
    await change('ACTIVE').expect(200);
    await user.reserve({ slotId, ...windowAt(60, 120) }).expect(201);
    await admin.call('patch', `/admin/slots/${UNKNOWN_ID}`, { status: 'ACTIVE' }).expect(404);
  });

  it('retires a hold that ran out when it takes the slot out of service', async () => {
    const [admin, user] = [await newAdmin(), await newUser()];
    const slotId = await slotIdOf('G-05');
    const { id } = (await user.reserve({ slotId, ...windowAt(60, 120) })).body.data;
    world.advance(6);
    await admin.call('patch', `/admin/slots/${slotId}`, { status: 'OUT_OF_SERVICE' }).expect(200);
    expect((await Reservation.findById(id)).status).toBe('EXPIRED');
    await admin.call('patch', `/admin/slots/${slotId}`, { status: 'ACTIVE' }).expect(200);
  });

  it('shows all bookings, one by its reference, and how full a facility is', async () => {
    const [admin, user] = [await newAdmin(), await newUser()];
    const book = async (code, from, to) =>
      (await user.reserve({ slotId: await slotIdOf(code), ...windowAt(from, to) }).expect(201)).body
        .data;
    const now = await book('G-03', 15, 120);
    await user.call('post', `/reservations/${now.id}/confirm`).expect(200);
    const later = await book('G-04', 300, 360);
    await user.call('post', `/reservations/${later.id}/confirm`).expect(200);
    world.advance(30);

    const { body } = await admin.call('get', '/admin/bookings').expect(200);
    expect(body.meta.total).toBe(2);
    expect(JSON.stringify(body)).not.toMatch(/driverId|tokenHash/);
    const one = await admin.call('get', `/admin/bookings?reference=${now.reference.toLowerCase()}`);
    expect(one.body.data.map(({ id }) => id)).toEqual([now.id]);
    const occupancy = await admin.call('get', '/admin/occupancy').expect(200);
    expect(occupancy.body.data).toEqual([
      {
        facilityId: expect.any(String),
        name: 'Riverside Central Parking',
        slotCount: 48,
        outOfService: 1,
        occupiedNow: 1,
        upcoming: 1,
      },
    ]);
  });
});
