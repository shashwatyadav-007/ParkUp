import { randomUUID } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';

import mongoose from 'mongoose';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { changeSlotStatus } from '../../src/modules/admin/slotStatus.service.js';
import { GuestSession } from '../../src/modules/guests/guestSession.model.js';
import { Reservation } from '../../src/modules/reservations/reservation.model.js';
import { Slot } from '../../src/modules/slots/slot.model.js';
import { runInTransaction } from '../../src/utils/transaction.js';
import {
  findOverlaps,
  newDriverId,
  requestFor,
  slotIdOf,
  startBookingWorld,
  versionOf,
  windowAt,
} from '../support/bookingWorld.js';

const ROUNDS = 20;
const NINE_TO_TEN = windowAt(60, 120);

let world;
let slotId;
let otherSlotId;

beforeAll(async () => {
  world = await startBookingWorld();
  slotId = await slotIdOf('G-03');
  otherSlotId = await slotIdOf('G-04');
});
beforeEach(() => world.reset());
afterEach(() => vi.restoreAllMocks());
afterAll(() => world?.stop());

/** The outcome of each promise: its reservation's status, or the code of its error. */
async function outcomes(promises) {
  const settled = await Promise.allSettled(promises);
  return settled.map(({ value, reason }) => {
    if (reason) return reason.code ?? reason;
    return value.reservation?.status ?? value.status;
  });
}

const count = (values, wanted) => values.filter((value) => value === wanted).length;

/** Takes the slot lock in another session, and keeps it until told otherwise. */
async function lockElsewhere(id) {
  const session = await mongoose.startSession();
  session.startTransaction();
  await Slot.updateOne({ _id: id }, { $inc: { reservationVersion: 1 } }, { session });
  return {
    session,
    async finish(how) {
      await session[how]();
      await session.endSession();
    },
  };
}

describe('competing requests', () => {
  it('CT-1: gives one of 50 simultaneous requests the slot', { timeout: 120_000 }, async () => {
    for (let round = 0; round < ROUNDS; round += 1) {
      await world.reset();
      const results = await outcomes(
        Array.from({ length: 50 }, () => world.service.reserve(requestFor(slotId, NINE_TO_TEN))),
      );
      expect(count(results, 'HELD')).toBe(1);
      expect(count(results, 'SLOT_UNAVAILABLE')).toBe(49);
      expect(await Reservation.countDocuments()).toBe(1);
    }
  });

  it('CT-2: never lets partly overlapping windows coexist', { timeout: 120_000 }, async () => {
    for (let round = 0; round < ROUNDS; round += 1) {
      await world.reset();
      const results = await outcomes(
        Array.from({ length: 12 }, (_, index) =>
          world.service.reserve(requestFor(slotId, windowAt(60 + index * 15, 120 + index * 15))),
        ),
      );
      expect(count(results, 'HELD')).toBeGreaterThanOrEqual(1);
      expect(count(results, 'HELD') + count(results, 'SLOT_UNAVAILABLE')).toBe(12);
      expect(await findOverlaps()).toEqual([]);
    }
  });

  it('CT-3: accepts windows that only touch', async () => {
    for (let round = 0; round < ROUNDS; round += 1) {
      await world.reset();
      const results = await outcomes([
        world.service.reserve(requestFor(slotId, windowAt(60, 120))),
        world.service.reserve(requestFor(slotId, windowAt(120, 180))),
      ]);
      expect(results).toEqual(['HELD', 'HELD']);
    }
  });

  it('CT-7: never books a slot while it is taken out of service', async () => {
    const adminId = newDriverId();
    await GuestSession.create({
      _id: adminId,
      tokenHash: randomUUID(),
      adminUntil: new Date('2100-01-01T00:00:00Z'),
    });
    const clock = () => new Date('2030-03-01T08:00:00Z');
    const change = (status) =>
      changeSlotStatus({ slotId: otherSlotId, status, adminId, clock, retryLimitMs: 3_000 });
    const seen = new Set();
    for (let round = 0; round < ROUNDS * 2; round += 1) {
      await world.reset();
      await change('ACTIVE');
      const before = await versionOf(otherSlotId);
      const reserve = () => world.service.reserve(requestFor(otherSlotId, NINE_TO_TEN));
      const close = () => change('OUT_OF_SERVICE').then(() => ({ status: 'CLOSED' }));
      // Closing looks up more first, so the booking starts a little later in each round.
      const [booking, closing] = await outcomes([delay(round % 20).then(reserve), close()]);
      expect([
        ['HELD', 'INVALID_STATE'],
        ['SLOT_UNAVAILABLE', 'CLOSED'],
      ]).toContainEqual([booking, closing]);
      const isOpen = (await Slot.findById(otherSlotId)).status === 'ACTIVE';
      expect(await Reservation.countDocuments({ status: 'HELD' })).toBe(isOpen ? 1 : 0);
      expect(await versionOf(otherSlotId)).toBe(before + 1);
      seen.add(booking);
    }
    await change('ACTIVE');
    expect(seen.size).toBe(2);
  });

  it.each(['OUT_OF_SERVICE', 'ACTIVE'])(
    'does not set a slot to %s for someone whose access has ended',
    async (status) => {
      const adminId = newDriverId();
      const clock = () => new Date('2030-03-01T08:00:00Z');
      // The check at the start of the request is passed; this is the one under the lock.
      await GuestSession.create({ _id: adminId, tokenHash: randomUUID(), adminUntil: clock() });
      const before = await Slot.findById(otherSlotId).lean();
      for (const slotIdToChange of [otherSlotId, newDriverId()]) {
        await expect(
          changeSlotStatus({ slotId: slotIdToChange, status, adminId, clock, retryLimitMs: 3_000 }),
        ).rejects.toMatchObject({
          code: 'NOT_FOUND',
          message: 'That parking slot does not exist.',
        });
      }
      expect(await Slot.findById(otherSlotId).lean()).toEqual(before);
    },
  );

  it('CT-16: frees a window by cancelling only once that is committed', async () => {
    for (let round = 0; round < ROUNDS; round += 1) {
      await world.reset();
      const driverId = newDriverId();
      const { reservation } = await world.service.reserve(
        requestFor(slotId, NINE_TO_TEN, driverId),
      );
      const [cancelled, rival] = await outcomes([
        world.service.cancel({ reservationId: reservation.id, driverId }),
        world.service.reserve(requestFor(slotId, NINE_TO_TEN)),
      ]);
      expect(cancelled).toBe('CANCELLED');
      expect(['HELD', 'SLOT_UNAVAILABLE']).toContain(rival);
      expect(await findOverlaps()).toEqual([]);
      if (rival !== 'HELD') await world.service.reserve(requestFor(slotId, NINE_TO_TEN));
      expect(await Reservation.countDocuments({ status: 'HELD' })).toBe(1);
    }
  });
});

describe('holds and late confirmation', () => {
  it('CT-9: refuses a late confirmation from a server whose clock is behind', async () => {
    const driverId = newDriverId();
    const first = await world.service.reserve(requestFor(slotId, NINE_TO_TEN, driverId));
    world.advance(6);
    const second = await world.service.reserve(requestFor(slotId, NINE_TO_TEN));
    await expect(
      world.serviceWithSkew(-5).confirm({ reservationId: first.reservation.id, driverId }),
    ).rejects.toMatchObject({ code: 'HOLD_EXPIRED', httpStatus: 409 });
    expect((await Reservation.findById(second.reservation.id)).status).toBe('HELD');
    expect(await findOverlaps()).toEqual([]);
  });

  it('CT-10: lets a confirmation stand that commits while a rival is trying', async () => {
    const { reservation } = await world.service.reserve(requestFor(slotId, NINE_TO_TEN));
    // To the rival, whose clock is ahead, this hold looks stale and free to take.
    const confirming = await lockElsewhere(slotId);
    await Reservation.updateOne(
      { _id: reservation.id, status: 'HELD' },
      { $set: { status: 'CONFIRMED' } },
      { session: confirming.session },
    );
    const attempts = vi.spyOn(Slot, 'findOneAndUpdate');
    const rival = outcomes([world.serviceWithSkew(6).reserve(requestFor(slotId, NINE_TO_TEN))]);
    await vi.waitFor(() => expect(attempts.mock.calls.length).toBeGreaterThan(1));
    await confirming.finish('commitTransaction');
    expect(await rival).toEqual(['SLOT_UNAVAILABLE']);
    expect((await Reservation.findById(reservation.id)).status).toBe('CONFIRMED');
    expect(await Reservation.countDocuments()).toBe(1);
  });

  it('lets either a confirmation or a rival win when the hold has just run out', async () => {
    for (let round = 0; round < ROUNDS; round += 1) {
      await world.reset();
      const driverId = newDriverId();
      const { reservation } = await world.service.reserve(
        requestFor(slotId, NINE_TO_TEN, driverId),
      );
      const results = await outcomes([
        world.service.confirm({ reservationId: reservation.id, driverId }),
        world.serviceWithSkew(6).reserve(requestFor(slotId, NINE_TO_TEN)),
      ]);
      expect([
        ['CONFIRMED', 'SLOT_UNAVAILABLE'],
        ['HOLD_EXPIRED', 'HELD'],
      ]).toContainEqual(results);
      expect(await findOverlaps()).toEqual([]);
    }
  });
});

describe('transactions and retries', () => {
  it('CT-11: undoes everything when it fails after the insert', async () => {
    const stale = await world.service.reserve(requestFor(slotId, NINE_TO_TEN));
    world.advance(6);
    const version = await versionOf(slotId);
    const create = Reservation.create.bind(Reservation);
    vi.spyOn(Reservation, 'create').mockImplementationOnce(async (...args) => {
      await create(...args);
      throw new Error('failed after the insert');
    });
    await expect(world.service.reserve(requestFor(slotId, NINE_TO_TEN))).rejects.toThrow(
      'failed after the insert',
    );
    expect(await Reservation.countDocuments()).toBe(1);
    expect((await Reservation.findById(stale.reservation.id)).status).toBe('HELD');
    expect(await versionOf(slotId)).toBe(version);
  });

  it('CT-12: tries again after a write conflict, and books once', async () => {
    const other = await lockElsewhere(slotId);
    const attempts = vi.spyOn(Slot, 'findOneAndUpdate');
    const booking = world.service.reserve(requestFor(slotId, NINE_TO_TEN));
    await vi.waitFor(() => expect(attempts.mock.calls.length).toBeGreaterThan(1));
    await other.finish('commitTransaction');
    expect((await booking).isNew).toBe(true);
    expect(await Reservation.countDocuments()).toBe(1);
  });

  it('CT-13: gives up in time when the slot stays locked, and can be repeated', async () => {
    const other = await lockElsewhere(slotId);
    const request = requestFor(slotId, NINE_TO_TEN);
    const began = performance.now();
    await expect(world.service.reserve(request)).rejects.toMatchObject({
      code: 'RETRY_LATER',
      httpStatus: 503,
    });
    const elapsedMs = performance.now() - began;
    expect(elapsedMs).toBeGreaterThan(2_500);
    expect(elapsedMs).toBeLessThan(4_000);
    await other.finish('abortTransaction');
    expect(await Reservation.countDocuments()).toBe(0);
    expect((await world.service.reserve(request)).isNew).toBe(true);
  });

  it.each([
    ['is never acknowledged', { code: 64, errmsg: 'waiting for replication timed out' }],
    ['is followed by a shutdown', { code: 91, errmsg: 'Replication is being shut down' }],
  ])('CT-14: keeps one record when the commit %s', async (_case, writeConcernError) => {
    const admin = mongoose.connection.db.admin();
    // The server commits, but every answer says that the result is unknown.
    await admin.command({
      configureFailPoint: 'failCommand',
      mode: 'alwaysOn',
      data: {
        failCommands: ['commitTransaction'],
        writeConcernError,
        errorLabels: ['UnknownTransactionCommitResult'],
      },
    });
    const request = requestFor(slotId, NINE_TO_TEN);
    try {
      await expect(world.service.reserve(request)).rejects.toMatchObject({ code: 'RETRY_LATER' });
    } finally {
      await admin.command({ configureFailPoint: 'failCommand', mode: 'off' });
      // The driver distrusts the server after the second error until its next check, which
      // can take ten seconds. Neither the repeat below nor the next test should meet that.
      await vi.waitFor(() => Slot.findById(slotId), { timeout: 25_000 });
    }
    const repeated = await world.service.reserve(request);
    expect(repeated.isNew).toBe(false);
    expect(await Reservation.countDocuments()).toBe(1);
  });

  it('CT-18: raises the version once per commit, and nothing else writes statuses', async () => {
    const driverId = newDriverId();
    const version = await versionOf(slotId);
    const { reservation } = await world.service.reserve(requestFor(slotId, NINE_TO_TEN, driverId));
    expect(await versionOf(slotId)).toBe(version + 1);
    await world.service.confirm({ reservationId: reservation.id, driverId });
    expect(await versionOf(slotId)).toBe(version + 2);
    await world.service.cancel({ reservationId: reservation.id, driverId });
    expect(await versionOf(slotId)).toBe(version + 3);

    const root = new URL('../../src/', import.meta.url);
    const writes =
      /\b(Reservation|Slot)\.(create|insertMany|update|findOneAnd|findByIdAnd|replace|delete|bulk|collection)|\.save\(/;
    const writers = readdirSync(root, { recursive: true })
      .filter(
        (name) =>
          name.endsWith('.js') &&
          writes.test(readFileSync(new URL(name.replaceAll('\\', '/'), root), 'utf8')),
      )
      .map((name) => name.split(/[\\/]/).at(-1));
    expect(writers.sort()).toEqual(['reservation.service.js', 'slot.service.js']);
  });

  it.each([
    ['the driver', () => Slot.collection],
    ['Mongoose', () => Slot],
  ])('CT-20: the lock conflicts through %s, as does a stale read', async (_case, target) => {
    const raise = (session) =>
      target().updateOne(
        { _id: new mongoose.Types.ObjectId(slotId) },
        { $inc: { reservationVersion: 1 } },
        { session },
      );
    const isConflict = (error) => error.hasErrorLabel('TransientTransactionError');

    const first = await mongoose.startSession();
    const second = await mongoose.startSession();
    try {
      first.startTransaction();
      second.startTransaction({ readConcern: { level: 'snapshot' } });
      await raise(first);
      await expect(raise(second)).rejects.toSatisfy(isConflict);
      await second.abortTransaction();

      // This one reads before the first commits, so its view is stale when it locks.
      second.startTransaction({ readConcern: { level: 'snapshot' } });
      await Slot.findById(slotId).session(second).lean();
      await first.commitTransaction();
      await expect(raise(second)).rejects.toSatisfy(isConflict);
      await second.abortTransaction();
    } finally {
      await first.endSession();
      await second.endSession();
    }
  });

  it('CT-20: applies the configured time limit', async () => {
    const other = await lockElsewhere(slotId);
    const began = performance.now();
    await expect(
      runInTransaction(
        (session) =>
          Slot.updateOne({ _id: slotId }, { $inc: { reservationVersion: 1 } }, { session }),
        { retryLimitMs: 400 },
      ),
    ).rejects.toMatchObject({ code: 'RETRY_LATER' });
    expect(performance.now() - began).toBeLessThan(1_200);
    await other.finish('abortTransaction');
  });
});

describe('idempotency', () => {
  it('CT-4: creates one reservation for one key sent many times at once', async () => {
    for (let round = 0; round < ROUNDS; round += 1) {
      await world.reset();
      const request = requestFor(slotId, NINE_TO_TEN);
      const results = await Promise.all(
        Array.from({ length: 10 }, () => world.service.reserve(request)),
      );
      expect(new Set(results.map(({ reservation }) => reservation.id)).size).toBe(1);
      expect(results.filter(({ isNew }) => isNew)).toHaveLength(1);
      expect(await Reservation.countDocuments()).toBe(1);
    }
  });

  it('CT-15: repeats the original, and refuses the key for another request', async () => {
    const request = requestFor(slotId, NINE_TO_TEN);
    const original = await world.service.reserve(request);
    const repeated = await world.service.reserve(request);
    expect(repeated).toEqual({ ...original, isNew: false });
    for (const change of [{ slotId: otherSlotId }, windowAt(60, 135)]) {
      await expect(world.service.reserve({ ...request, ...change })).rejects.toMatchObject({
        code: 'IDEMPOTENCY_MISMATCH',
      });
    }
    expect(await Reservation.countDocuments()).toBe(1);
  });

  it('CT-15: books one slot when one key is sent at once for two', async () => {
    for (let round = 0; round < ROUNDS; round += 1) {
      await world.reset();
      const shared = { driverId: newDriverId(), idempotencyKey: randomUUID(), ...NINE_TO_TEN };
      const results = await outcomes([
        world.service.reserve({ ...shared, slotId }),
        world.service.reserve({ ...shared, slotId: otherSlotId }),
      ]);
      expect(results.sort()).toEqual(['HELD', 'IDEMPOTENCY_MISMATCH']);
      expect(await Reservation.countDocuments()).toBe(1);
    }
  });
});
