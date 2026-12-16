import { callApi } from '../../services/api';
import { nothing, oneOf, record, text } from '../../services/decode';
import { dataOf, pageOf, VEHICLE_TYPES, type VehicleType } from '../facilities/facilities';

export interface VehicleDetails {
  registration: string;
  type: VehicleType;
  model: string;
}
export interface Vehicle extends VehicleDetails {
  id: string;
}

const vehicle = record<Vehicle>({
  id: text,
  registration: text,
  type: oneOf(VEHICLE_TYPES),
  model: text,
});

export async function fetchVehicles(signal: AbortSignal): Promise<Vehicle[]> {
  return (await callApi('/vehicles', pageOf(vehicle), { signal })).data;
}

export const addVehicle = (body: VehicleDetails) =>
  callApi('/vehicles', dataOf(vehicle), { method: 'POST', body });

export const removeVehicle = (id: string) =>
  callApi(`/vehicles/${id}`, nothing, { method: 'DELETE' });
