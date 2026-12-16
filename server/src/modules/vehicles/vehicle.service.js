import { AppError } from '../../utils/AppError.js';
import { Vehicle } from './vehicle.model.js';

const DUPLICATE_KEY = 11000;
const MAX_VEHICLES = 10;

const toVehicle = ({ _id, registration, type, model }) => ({
  id: String(_id),
  registration,
  type,
  model,
});

/** Lists a driver's own vehicles. There are never more than a few. */
export async function listVehicles(driverId) {
  const vehicles = await Vehicle.find({ driverId }).sort({ createdAt: 1 }).lean();
  return vehicles.map(toVehicle);
}

/** @throws {AppError} VEHICLE_EXISTS or BOOKING_POLICY_VIOLATION */
export async function addVehicle({ driverId, registration, type, model }) {
  if ((await Vehicle.countDocuments({ driverId })) >= MAX_VEHICLES) {
    const message = `You can save at most ${MAX_VEHICLES} vehicles.`;
    throw new AppError('BOOKING_POLICY_VIOLATION', 422, message);
  }
  try {
    const vehicle = await Vehicle.create({ driverId, registration, type, model });
    return toVehicle(vehicle);
  } catch (error) {
    if (error?.code !== DUPLICATE_KEY) throw error;
    throw new AppError('VEHICLE_EXISTS', 409, 'You have already saved this vehicle.');
  }
}

/** Removes a driver's own vehicle. Bookings keep their own copy of its details. */
export async function removeVehicle({ driverId, vehicleId }) {
  const { deletedCount } = await Vehicle.deleteOne({ _id: vehicleId, driverId });
  if (deletedCount === 0) throw new AppError('NOT_FOUND', 404, 'That vehicle does not exist.');
}

/**
 * Returns a driver's own vehicle for a booking.
 *
 * @throws {AppError} NOT_FOUND, also for someone else's vehicle
 */
export async function getOwnVehicle({ driverId, vehicleId, session }) {
  const vehicle = await Vehicle.findOne({ _id: vehicleId, driverId }).session(session).lean();
  if (!vehicle) throw new AppError('NOT_FOUND', 404, 'That vehicle does not exist.');
  return toVehicle(vehicle);
}
