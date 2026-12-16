import { z } from 'zod';

import {
  instant,
  isOrderedWindow,
  objectId,
  orderedWindowError,
  pagination,
} from '../../utils/validate.js';

export const reserveBody = z
  .strictObject({
    slotId: objectId,
    startAt: instant,
    endAt: instant,
    vehicleId: objectId.optional(),
  })
  .refine(isOrderedWindow, orderedWindowError);

export const reserveHeaders = z.object({
  'idempotency-key': z.uuid({ error: 'must be a UUID' }),
});

export const reservationParams = z.strictObject({ id: objectId });

export const listQuery = pagination.extend({
  view: z
    .enum(['upcoming', 'past', 'cancelled'], {
      error: 'must be one of upcoming, past, cancelled',
    })
    .optional(),
});
