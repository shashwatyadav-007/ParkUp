import { Router } from 'express';
import { z } from 'zod';

import {
  instant,
  isOrderedWindow,
  objectId,
  orderedWindowError,
  validate,
} from '../../utils/validate.js';
import { AppError } from '../../utils/AppError.js';
import { quote } from '../pricing/quote.js';
import { listSlots } from '../slots/slot.service.js';
import { getAvailability } from './availability.service.js';
import { facilityParams, searchQuery } from './facility.schema.js';
import { getFacility, listLocalities } from './facility.service.js';
import { isOpenDuring } from './openingHours.js';
import { searchFacilities } from './search.service.js';

const windowQuery = z
  .strictObject({ startAt: instant, endAt: instant })
  .refine(isOrderedWindow, orderedWindowError);

const quoteQuery = z
  .strictObject({ slotId: objectId, startAt: instant, endAt: instant })
  .refine(isOrderedWindow, orderedWindowError);

/** Public: nothing here identifies a driver. */
export function createFacilityRouter({ clock }) {
  const router = Router();

  router.get('/', async (req, res) => {
    const search = validate(searchQuery, req.query);
    const { page, limit } = search;
    const { facilities, total } = await searchFacilities(search, clock());
    res.json({ data: facilities, meta: { page, limit, total } });
  });

  router.get('/:id', async (req, res) => {
    const { id } = validate(facilityParams, req.params);
    res.json({ data: await getFacility(id) });
  });

  router.get('/:id/availability', async (req, res) => {
    const { id: facilityId } = validate(facilityParams, req.params);
    const { startAt, endAt } = validate(windowQuery, req.query);
    res.json({ data: await getAvailability({ facilityId, startAt, endAt, now: clock() }) });
  });

  router.get('/:id/quote', async (req, res) => {
    const { id } = validate(facilityParams, req.params);
    const { slotId, startAt, endAt } = validate(quoteQuery, req.query);
    const facility = await getFacility(id);
    const slot = (await listSlots(id)).find((each) => each.id === slotId);
    const price = slot && quote({ facility, slot, startAt, endAt });
    if (!price) throw new AppError('NOT_FOUND', 404, 'There is no price for that slot.');
    res.json({ data: { ...price, isOpen: isOpenDuring(facility, { startAt, endAt }) } });
  });

  return router;
}

/** Public, as above. */
export function createLocalityRouter() {
  const router = Router();
  router.get('/', async (_req, res) => {
    const localities = await listLocalities();
    const meta = { page: 1, limit: localities.length, total: localities.length };
    res.json({ data: localities, meta });
  });
  return router;
}
