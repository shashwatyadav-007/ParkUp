import { Router } from 'express';

import { requireDriver } from '../../middleware/requireDriver.js';
import { createReservationController } from './reservation.controller.js';
import { createReservationService } from './reservation.service.js';

/** Every route needs a driver, who can reach only their own reservations. */
export function createReservationRouter({ clock, policy }) {
  const controller = createReservationController(createReservationService({ clock, policy }));
  const router = Router();
  router.use(requireDriver);
  router.post('/', controller.reserve);
  router.get('/', controller.list);
  router.post('/:id/confirm', controller.confirm);
  router.post('/:id/cancel', controller.cancel);
  return router;
}
