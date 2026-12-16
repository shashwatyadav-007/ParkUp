import { randomUUID } from 'node:crypto';

import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { Facility } from '../../src/modules/facilities/facility.model.js';
import { Reservation } from '../../src/modules/reservations/reservation.model.js';
import { Slot } from '../../src/modules/slots/slot.model.js';
import {
  facilityInput,
  slotIdOf,
  startBookingWorld,
  versionOf,
  windowAt,
} from '../support/bookingWorld.js';
import { CLIENT_ORIGIN } from '../support/testConfig.js';

const NINE_TO_TEN = windowAt(60, 120);
const UNKNOWN_ID = 'f'.repeat(24);

let world;
let facilityId;
let slotId;

beforeAll(async () => {
  world = await startBookingWorld();
  facilityId = String((await Facility.findOne().lean())._id);
  slotId = await slotIdOf('G-03');
});
beforeEach(() => world.reset());
afterAll(() => world?.stop());

/** A browser with its own guest session. */
async function newDriver() {
  const agent = request.agent(world.app);
  await agent.post('/api/v1/session').expect(204);
  return {
    reserve: (body = {}, key = randomUUID()) =>
      agent
        .post('/api/v1/reservations')
        .set('Idempotency-Key', key)
        .send({ slotId, ...NINE_TO_TEN, ...body }),
    act: (id, action) => agent.post(`/api/v1/reservations/${id}/${action}`),
    list: (query = '') => agent.get(`/api/v1/reservations${query}`),
  };
}

async function availabilityOf(code, window = NINE_TO_TEN) {
  const response = await request(world.app)
    .get(`/api/v1/facilities/${facilityId}/availability`)
    .query({ startAt: window.startAt.toISOString(), endAt: window.endAt.toISOString() })
    .expect(200);
  return response.body.data.floors.flatMap(({ slots }) => slots).find((slot) => slot.code === code)
    .availability;
}

describe('browsing', () => {
  it('lists facilities with their floors', async () => {
    const { body } = await request(world.app).get('/api/v1/facilities').expect(200);
    expect(body.meta).toEqual({ page: 1, limit: 20, total: 1 });
    expect(body.data).toEqual([
      {
        id: facilityId,
        ...facilityInput(),
        isDemo: false,
        timeZone: 'Asia/Kolkata',
        distanceMeters: null,
        freeSlotCount: null,
        slotCount: 48,
        hasEvCharging: true,
        floors: [
          { level: 0, name: 'Ground floor' },
          { level: 1, name: 'First floor' },
          { level: 2, name: 'Second floor' },
        ],
      },
    ]);
  });

  it('shows numbered slots on each floor, and those out of service', async () => {
    const { body } = await request(world.app)
      .get(`/api/v1/facilities/${facilityId}/availability`)
      .query({ startAt: '2030-03-01T09:00:00Z', endAt: '2030-03-01T15:30:00+05:30' })
      .expect(200);
    expect(body.data.floors.map(({ slots }) => slots.length)).toEqual([16, 16, 16]);
    expect(body.data.floors[1].slots[0]).toEqual({
      id: expect.any(String),
      code: 'F1-01',
      type: 'STANDARD',
      vehicleType: 'CAR',
      availability: 'AVAILABLE',
    });
    expect(await availabilityOf('G-07')).toBe('UNAVAILABLE');
  });

  it('shows a slot as reserved only for overlapping windows, and never by whom', async () => {
    const driver = await newDriver();
    await driver.reserve().expect(201);
    expect(await availabilityOf('G-03')).toBe('RESERVED');
    expect(await availabilityOf('G-03', windowAt(90, 180))).toBe('RESERVED');
    expect(await availabilityOf('G-03', windowAt(120, 180))).toBe('AVAILABLE');
    expect(await availabilityOf('G-04')).toBe('AVAILABLE');
  });

  it.each([
    ['an unknown facility', `/facilities/${UNKNOWN_ID}`, 404, 'NOT_FOUND'],
    ['a malformed ID', '/facilities/abc', 400, 'VALIDATION_FAILED'],
    ['too large a page', '/facilities?limit=101', 400, 'VALIDATION_FAILED'],
  ])('refuses %s', async (_case, path, status, code) => {
    const { body } = await request(world.app).get(`/api/v1${path}`).expect(status);
    expect(body.error.code).toBe(code);
  });

  it.each([
    ['no window', ''],
    ['a window that ends first', '?startAt=2030-03-01T10:00:00Z&endAt=2030-03-01T09:00:00Z'],
    ['times without a zone', '?startAt=2030-03-01T09:00:00&endAt=2030-03-01T10:00:00'],
    ['an operator', '?startAt[$gt]=&endAt=2030-03-01T10:00:00Z'],
  ])('refuses availability for %s', async (_case, query) => {
    const { body } = await request(world.app)
      .get(`/api/v1/facilities/${facilityId}/availability${query}`)
      .expect(400);
    expect(body.error.details.length).toBeGreaterThan(0);
  });
});

describe('guest sessions', () => {
  it('gives a cookie that scripts cannot read, and stores only its hash', async () => {
    const response = await request(world.app).post('/api/v1/session').expect(204);
    const [cookie] = response.headers['set-cookie'];
    expect(cookie).toMatch(/^parkup_guest=[\w-]{43};.*Path=\/api;.*HttpOnly; SameSite=Lax$/);
    const token = cookie.slice('parkup_guest='.length).split(';')[0];
    const again = await request(world.app)
      .post('/api/v1/session')
      .set('Cookie', `parkup_guest=${token}`);
    expect(again.headers).not.toHaveProperty('set-cookie');
    expect(JSON.stringify(world.logLines)).not.toContain(token);
  });

  it.each([
    ['no session', undefined],
    ['an invented one', 'parkup_guest=invented'],
  ])('refuses reservations with %s', async (_case, cookie) => {
    for (const [method, path] of [
      ['post', ''],
      ['get', ''],
      ['post', `/${UNKNOWN_ID}/confirm`],
      ['post', `/${UNKNOWN_ID}/cancel`],
    ]) {
      const call = request(world.app)[method](`/api/v1/reservations${path}`);
      if (cookie) call.set('Cookie', cookie);
      expect((await call.expect(401)).body.error.code).toBe('UNAUTHENTICATED');
    }
  });

  it('refuses changes that another site makes a browser send', async () => {
    const send = (origin) =>
      request(world.app).post('/api/v1/session').set('Origin', origin).send();
    expect((await send('http://other.test')).status).toBe(403);
    const allowed = await send(CLIENT_ORIGIN);
    expect(allowed.status).toBe(204);
    expect(allowed.headers['access-control-allow-credentials']).toBe('true');
  });
});

describe('reserving', () => {
  it('holds a slot, confirms it, and stores both', async () => {
    const driver = await newDriver();
    const { body } = await driver.reserve().expect(201);
    expect(body.data).toMatchObject({
      status: 'HELD',
      startAt: '2030-03-01T09:00:00.000Z',
      endAt: '2030-03-01T10:00:00.000Z',
      holdExpiresAt: '2030-03-01T08:05:00.000Z',
      canConfirm: true,
      canCancel: true,
      facility: { id: facilityId, name: 'Riverside Central Parking' },
      slot: { id: slotId, code: 'G-03', floorName: 'Ground floor' },
    });
    expect(body.data).not.toHaveProperty('driverId');

    const confirmed = await driver.act(body.data.id, 'confirm').expect(200);
    expect(confirmed.body.data).toMatchObject({ status: 'CONFIRMED', canConfirm: false });
    expect((await Reservation.findById(body.data.id)).status).toBe('CONFIRMED');
    await driver.act(body.data.id, 'confirm').expect(200);
  });

  it('answers a repeated request with the original', async () => {
    const driver = await newDriver();
    const key = randomUUID();
    const first = await driver.reserve({}, key).expect(201);
    const second = await driver.reserve({}, key).expect(200);
    expect(second.body.data.id).toBe(first.body.data.id);
  });

  it('refuses a slot that is taken, until the hold runs out', async () => {
    const [first, second] = [await newDriver(), await newDriver()];
    const held = await first.reserve().expect(201);
    expect((await second.reserve().expect(409)).body.error.code).toBe('SLOT_UNAVAILABLE');

    world.advance(6);
    expect(await availabilityOf('G-03')).toBe('AVAILABLE');
    expect((await first.list()).body.data[0]).toMatchObject({
      status: 'EXPIRED',
      canConfirm: false,
      canCancel: false,
    });
    await second.reserve().expect(201);
    const late = await first.act(held.body.data.id, 'confirm').expect(409);
    expect(late.body.error.code).toBe('HOLD_EXPIRED');
  });

  it('gives one of 20 drivers the slot when all ask at once', async () => {
    const drivers = await Promise.all(Array.from({ length: 20 }, newDriver));
    const responses = await Promise.all(drivers.map((driver) => driver.reserve()));
    const statuses = responses.map(({ status }) => status);
    expect(statuses.filter((status) => status === 201)).toHaveLength(1);
    expect(statuses.filter((status) => status === 409)).toHaveLength(19);
    expect(await Reservation.countDocuments()).toBe(1);
  });

  it('refuses a slot that is out of service, and one that does not exist', async () => {
    const driver = await newDriver();
    const closed = await driver.reserve({ slotId: await slotIdOf('G-07') }).expect(409);
    expect(closed.body.error.code).toBe('SLOT_UNAVAILABLE');
    await driver.reserve({ slotId: UNKNOWN_ID }).expect(404);
  });

  it.each([
    ['in the past', windowAt(-60, 60)],
    ['starting this moment', windowAt(0, 60)],
    ['too far ahead', windowAt(31 * 24 * 60, 31 * 24 * 60 + 60)],
    ['between the steps', windowAt(65, 125)],
    ['too short', windowAt(60, 75)],
    ['too long', windowAt(60, 60 + 25 * 60)],
  ])('refuses a window %s, and says why', async (_case, window) => {
    const driver = await newDriver();
    const { body } = await driver.reserve(window).expect(422);
    expect(body.error.code).toBe('BOOKING_POLICY_VIOLATION');
    expect(await Reservation.countDocuments()).toBe(0);
  });

  it.each([
    ['slotId', { slotId: { $gt: '' } }],
    ['startAt', { startAt: 'tomorrow' }],
    ['endAt', { endAt: NINE_TO_TEN.startAt }],
    ['status', { status: 'CONFIRMED' }],
    ['driverId', { driverId: UNKNOWN_ID }],
  ])('refuses an invalid or unknown %s', async (field, change) => {
    const driver = await newDriver();
    const { body } = await driver.reserve(change).expect(400);
    expect(body.error.code).toBe('VALIDATION_FAILED');
    expect(body.error.details.map((detail) => detail.field)).toEqual([field]);
    expect(await Reservation.countDocuments()).toBe(0);
  });

  it('requires an idempotency key', async () => {
    const driver = await newDriver();
    const { body } = await driver.reserve({}, 'not-a-uuid').expect(400);
    expect(body.error.details[0].field).toBe('idempotency-key');
  });

  it('asks a client to come back when the slot is too busy', async () => {
    const session = await Slot.startSession();
    session.startTransaction();
    await Slot.updateOne({ _id: slotId }, { $inc: { reservationVersion: 1 } }, { session });
    const driver = await newDriver();
    const response = await driver.reserve().expect(503);
    await session.abortTransaction();
    await session.endSession();
    expect(response.body.error.code).toBe('RETRY_LATER');
    expect(response.headers['retry-after']).toBe('1');
  });
});

describe('my bookings', () => {
  it('lists only the caller’s own, latest first, in pages', async () => {
    const [driver, other] = [await newDriver(), await newDriver()];
    await driver.reserve(windowAt(60, 120)).expect(201);
    await driver.reserve(windowAt(180, 240)).expect(201);
    await other.reserve(windowAt(300, 360)).expect(201);

    const { body } = await driver.list('?limit=1').expect(200);
    expect(body.meta).toEqual({ page: 1, limit: 1, total: 2 });
    expect(body.data.map(({ startAt }) => startAt)).toEqual(['2030-03-01T11:00:00.000Z']);
    expect((await driver.list()).body.data).toHaveLength(2);
  });

  it('cancels a booking, which frees the slot for others', async () => {
    const [driver, other] = [await newDriver(), await newDriver()];
    const { id } = (await driver.reserve().expect(201)).body.data;
    await driver.act(id, 'confirm').expect(200);
    const { body } = await driver.act(id, 'cancel').expect(200);
    expect(body.data).toMatchObject({ status: 'CANCELLED', canCancel: false });
    expect(await availabilityOf('G-03')).toBe('AVAILABLE');
    await other.reserve().expect(201);
    await driver.act(id, 'cancel').expect(200);
    const late = await driver.act(id, 'confirm').expect(409);
    expect(late.body.error.code).toBe('INVALID_STATE');
  });

  it('does not cancel a booking that has started', async () => {
    const driver = await newDriver();
    const { id } = (await driver.reserve().expect(201)).body.data;
    await driver.act(id, 'confirm').expect(200);
    world.advance(60);
    expect((await driver.list()).body.data[0].canCancel).toBe(false);
    const { body } = await driver.act(id, 'cancel').expect(422);
    expect(body.error.code).toBe('BOOKING_POLICY_VIOLATION');
    expect((await Reservation.findById(id)).status).toBe('CONFIRMED');
  });

  it.each(['HELD', 'CONFIRMED', 'CANCELLED', 'EXPIRED'])(
    'hides a %s reservation from other drivers, and changes nothing',
    async (status) => {
      const [owner, stranger] = [await newDriver(), await newDriver()];
      const { id } = (await owner.reserve().expect(201)).body.data;
      if (status === 'CONFIRMED') await owner.act(id, 'confirm').expect(200);
      if (status === 'CANCELLED') await owner.act(id, 'cancel').expect(200);
      if (status === 'EXPIRED') {
        world.advance(6);
        await owner.reserve().expect(201);
      }
      const before = await Reservation.findById(id).lean();
      expect(before.status).toBe(status);
      const version = await versionOf(slotId);

      for (const action of ['confirm', 'cancel']) {
        const theirs = await stranger.act(id, action).expect(404);
        const missing = await stranger.act(UNKNOWN_ID, action).expect(404);
        expect({ ...theirs.body.error, requestId: '' }).toEqual({
          ...missing.body.error,
          requestId: '',
        });
      }
      expect(await Reservation.findById(id).lean()).toEqual(before);
      expect(await versionOf(slotId)).toBe(version);
    },
  );
});
