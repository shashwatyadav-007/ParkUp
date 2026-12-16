import { Router } from 'express';
import { z } from 'zod';

import { requireDriver } from '../../middleware/requireDriver.js';
import { objectId, validate } from '../../utils/validate.js';
import { vehicleType } from '../facilities/facility.schema.js';
import { addVehicle, listVehicles, removeVehicle } from './vehicle.service.js';

// State series such as KA 01 AB 1234, and the Bharat series such as 22 BH 1234 AA.
const REGISTRATION = /^(?:[A-Z]{2}\d{1,2}[A-Z]{0,3}\d{4}|\d{2}BH\d{4}[A-Z]{1,2})$/;

const vehicleBody = z.strictObject({
  registration: z
    .string({ error: 'is required' })
    .max(20, { error: 'is too long' })
    .transform((value) => value.replace(/[\s-]/g, '').toUpperCase())
    .refine((value) => REGISTRATION.test(value), {
      error: 'must be an Indian registration number, such as KA 01 AB 1234',
    }),
  type: vehicleType,
  model: z
    .string({ error: 'is required' })
    .trim()
    .min(1, { error: 'is required' })
    .max(60, { error: 'must have at most 60 characters' }),
});
const vehicleParams = z.strictObject({ id: objectId });

/** Every route needs a driver, who can reach only their own vehicles. */
export function createVehicleRouter() {
  const router = Router();
  router.use(requireDriver);

  router.get('/', async (req, res) => {
    const vehicles = await listVehicles(req.driverId);
    const meta = { page: 1, limit: vehicles.length, total: vehicles.length };
    res.json({ data: vehicles, meta });
  });

  router.post('/', async (req, res) => {
    const { registration, type, model } = validate(vehicleBody, req.body);
    const vehicle = await addVehicle({ driverId: req.driverId, registration, type, model });
    res.status(201).json({ data: vehicle });
  });

  router.delete('/:id', async (req, res) => {
    const { id: vehicleId } = validate(vehicleParams, req.params);
    await removeVehicle({ driverId: req.driverId, vehicleId });
    res.status(204).end();
  });

  return router;
}
