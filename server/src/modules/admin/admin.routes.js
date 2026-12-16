import { timingSafeEqual, createHash } from 'node:crypto';

import { Router } from 'express';
import { z } from 'zod';

import { requireAdmin } from '../../middleware/requireAdmin.js';
import { requireDriver } from '../../middleware/requireDriver.js';
import { AppError } from '../../utils/AppError.js';
import { objectId, pagination, validate } from '../../utils/validate.js';
import { facilityBody, facilityParams, vehicleType } from '../facilities/facility.schema.js';
import {
  createFacility,
  getFacilityForAdmin,
  listAllFacilities,
  updateFacility,
} from '../facilities/facility.service.js';
import { createEnquiryAdminRouter } from '../enquiries/enquiry.routes.js';
import { isAdmin, setAdminUntil } from '../guests/guestSession.service.js';
import { createReservationService } from '../reservations/reservation.service.js';
import { SLOT_STATUS, SLOT_TYPES } from '../slots/slot.model.js';
import { addSlots, listSlots, summarizeSlots } from '../slots/slot.service.js';
import { changeSlotStatus } from './slotStatus.service.js';

const ADMIN_SESSION_MS = 8 * 60 * 60 * 1000;

const signInBody = z.strictObject({ accessKey: z.string({ error: 'is required' }).max(200) });
const slotsBody = z.strictObject({
  floor: z.number().int(),
  type: z.enum(SLOT_TYPES, { error: `must be one of ${SLOT_TYPES.join(', ')}` }),
  vehicleType,
  codes: z
    .array(
      z.string().regex(/^[A-Z0-9][A-Z0-9-]{0,9}$/, {
        error: 'must be up to 10 capital letters, digits and hyphens',
      }),
    )
    .min(1, { error: 'must have at least one code' })
    .max(50, { error: 'must have at most 50 codes' })
    .refine((codes) => new Set(codes).size === codes.length, { error: 'must not repeat a code' }),
});
const slotStatusBody = z.strictObject({
  status: z.enum(Object.values(SLOT_STATUS), { error: 'must be ACTIVE or OUT_OF_SERVICE' }),
});
const bookingsQuery = pagination.extend({
  facilityId: objectId.optional(),
  reference: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^PU-[0-9A-Z]{8}$/, { error: 'must look like PU-7K3M9QXD' })
    .optional(),
});

// Hashed first, because timingSafeEqual needs equal lengths.
const digest = (value) => createHash('sha256').update(value).digest();
const isSameKey = (given, expected) => timingSafeEqual(digest(given), digest(expected));

/** Every route but `/session` needs an administrator, checked here on the server. */
export function createAdminRouter({ accessKey, clock, policy }) {
  const { retryLimitMs } = policy;
  const reservations = createReservationService({ clock, policy });
  const router = Router();
  router.use(requireDriver);

  router.get('/session', async (req, res) => {
    res.json({ data: { isAdmin: await isAdmin(req.driverId, { now: clock() }) } });
  });

  router.post('/session', async (req, res) => {
    const { accessKey: given } = validate(signInBody, req.body);
    if (!accessKey || !isSameKey(given, accessKey)) {
      req.log.warn('Administrator sign-in refused');
      throw new AppError('FORBIDDEN', 403, 'That access key is not correct.');
    }
    await setAdminUntil(req.driverId, new Date(clock().getTime() + ADMIN_SESSION_MS));
    req.log.info('Administrator signed in');
    res.status(204).end();
  });

  router.delete('/session', async (req, res) => {
    await setAdminUntil(req.driverId, null);
    res.status(204).end();
  });

  router.use(requireAdmin({ clock }));
  router.use('/enquiries', createEnquiryAdminRouter());

  router.get('/facilities', async (req, res) => {
    const { page, limit } = validate(pagination, req.query);
    const { facilities, total } = await listAllFacilities({ page, limit });
    res.json({ data: facilities, meta: { page, limit, total } });
  });

  router.post('/facilities', async (req, res) => {
    const facility = await createFacility(validate(facilityBody, req.body));
    req.log.info({ facilityId: facility.id }, 'Facility created');
    res.status(201).json({ data: facility });
  });

  router.put('/facilities/:id', async (req, res) => {
    const { id } = validate(facilityParams, req.params);
    const facility = await updateFacility(id, validate(facilityBody, req.body));
    req.log.info({ facilityId: id }, 'Facility changed');
    res.json({ data: facility });
  });

  router.get('/facilities/:id/slots', async (req, res) => {
    const { id } = validate(facilityParams, req.params);
    await getFacilityForAdmin(id);
    const slots = await listSlots(id);
    res.json({ data: slots, meta: { page: 1, limit: slots.length, total: slots.length } });
  });

  router.post('/facilities/:id/slots', async (req, res) => {
    const { id: facilityId } = validate(facilityParams, req.params);
    const { floor, type, vehicleType: slotVehicleType, codes } = validate(slotsBody, req.body);
    const facility = await getFacilityForAdmin(facilityId);
    if (!facility.floors.some(({ level }) => level === floor)) {
      throw new AppError('NOT_FOUND', 404, 'The facility does not have that floor.');
    }
    if (!facility.rates.some((rate) => rate.vehicleType === slotVehicleType)) {
      const message = 'Set a rate for this type of vehicle before adding slots for it.';
      throw new AppError('INVALID_STATE', 409, message);
    }
    const slots = { facilityId, floor, type, vehicleType: slotVehicleType, codes };
    await addSlots({ ...slots, retryLimitMs });
    req.log.info({ facilityId, count: codes.length }, 'Slots added');
    res.status(201).json({ data: { slotsCreated: codes.length } });
  });

  router.patch('/slots/:id', async (req, res) => {
    const { id: slotId } = validate(facilityParams, req.params);
    const { status } = validate(slotStatusBody, req.body);
    await changeSlotStatus({ slotId, status, adminId: req.driverId, clock, retryLimitMs });
    req.log.info({ slotId, status }, 'Slot status changed');
    res.json({ data: { id: slotId, isActive: status === SLOT_STATUS.ACTIVE } });
  });

  router.get('/bookings', async (req, res) => {
    const { facilityId, reference, page, limit } = validate(bookingsQuery, req.query);
    const result = await reservations.listForAdmin({ facilityId, reference, page, limit });
    res.json({ data: result.reservations, meta: { page, limit, total: result.total } });
  });

  router.get('/occupancy', async (_req, res) => {
    const { facilities, total } = await listAllFacilities({ page: 1, limit: 100 });
    const counts = await reservations.countByFacility();
    const summaries = await summarizeSlots(facilities.map(({ id }) => id));
    const data = facilities.map(({ id, name, slotCount }) => ({
      facilityId: id,
      name,
      slotCount,
      outOfService: summaries.get(id)?.outOfService ?? 0,
      occupiedNow: counts.get(id)?.occupiedNow ?? 0,
      upcoming: counts.get(id)?.upcoming ?? 0,
    }));
    res.json({ data, meta: { page: 1, limit: 100, total } });
  });

  return router;
}
