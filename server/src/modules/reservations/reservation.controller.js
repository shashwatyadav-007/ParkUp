import { validate } from '../../utils/validate.js';
import { listQuery, reservationParams, reserveBody, reserveHeaders } from './reservation.schema.js';

export function createReservationController(service) {
  return {
    async reserve(req, res) {
      const { 'idempotency-key': idempotencyKey } = validate(reserveHeaders, req.headers);
      const { slotId, startAt, endAt, vehicleId } = validate(reserveBody, req.body);
      const { driverId } = req;
      const request = { driverId, idempotencyKey, slotId, startAt, endAt, vehicleId };
      const { reservation, isNew } = await service.reserve(request);
      if (isNew) req.log.info({ reservationId: reservation.id }, 'Slot held');
      res.status(isNew ? 201 : 200).json({ data: reservation });
    },

    async list(req, res) {
      const { view, page, limit } = validate(listQuery, req.query);
      const { reservations, total } = await service.list({
        driverId: req.driverId,
        view,
        page,
        limit,
      });
      res.json({ data: reservations, meta: { page, limit, total } });
    },

    async confirm(req, res) {
      const { id: reservationId } = validate(reservationParams, req.params);
      const reservation = await service.confirm({ reservationId, driverId: req.driverId });
      req.log.info({ reservationId }, 'Reservation confirmed');
      res.json({ data: reservation });
    },

    async cancel(req, res) {
      const { id: reservationId } = validate(reservationParams, req.params);
      const reservation = await service.cancel({ reservationId, driverId: req.driverId });
      req.log.info({ reservationId }, 'Reservation cancelled');
      res.json({ data: reservation });
    },
  };
}
