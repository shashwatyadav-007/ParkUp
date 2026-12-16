import { callApi } from '../../services/api';
import { boolean, nothing, number, oneOf, record, text } from '../../services/decode';
import {
  dataOf,
  type Facility,
  facility,
  type FacilityDetails,
  type Page,
  pageOf,
  SLOT_TYPES,
  type SlotType,
  VEHICLE_TYPES,
  type VehicleType,
} from '../facilities/facilities';
import { PAGE_SIZE, type Reservation, reservation } from '../reservations/reservations';

export async function fetchIsAdmin(signal: AbortSignal): Promise<boolean> {
  const answer = dataOf(record<{ isAdmin: boolean }>({ isAdmin: boolean }));
  return (await callApi('/admin/session', answer, { signal })).isAdmin;
}
export const signIn = (accessKey: string) =>
  callApi('/admin/session', nothing, { method: 'POST', body: { accessKey } });
export const signOut = () => callApi('/admin/session', nothing, { method: 'DELETE' });

export async function fetchAllFacilities(signal: AbortSignal): Promise<Facility[]> {
  return (await callApi('/admin/facilities?limit=100', pageOf(facility), { signal })).data;
}
/** Creates a facility, or replaces the details of the one with this ID. */
export const saveFacility = (id: string | undefined, body: FacilityDetails) =>
  id === undefined
    ? callApi('/admin/facilities', dataOf(facility), { method: 'POST', body })
    : callApi(`/admin/facilities/${id}`, dataOf(facility), { method: 'PUT', body });

export interface AdminSlot {
  id: string;
  floor: number;
  code: string;
  type: SlotType;
  vehicleType: VehicleType;
  isActive: boolean;
}
const slot = record<AdminSlot>({
  id: text,
  floor: number,
  code: text,
  type: oneOf(SLOT_TYPES),
  vehicleType: oneOf(VEHICLE_TYPES),
  isActive: boolean,
});

export async function fetchSlots(facilityId: string, signal: AbortSignal): Promise<AdminSlot[]> {
  const path = `/admin/facilities/${facilityId}/slots`;
  return (await callApi(path, pageOf(slot), { signal })).data;
}
export interface NewSlots {
  floor: number;
  type: SlotType;
  vehicleType: VehicleType;
  codes: string[];
}
export const addSlots = (facilityId: string, body: NewSlots) =>
  callApi(`/admin/facilities/${facilityId}/slots`, nothing, { method: 'POST', body });
export const setSlotActive = (slotId: string, isActive: boolean) =>
  callApi(`/admin/slots/${slotId}`, nothing, {
    method: 'PATCH',
    body: { status: isActive ? 'ACTIVE' : 'OUT_OF_SERVICE' },
  });

export function fetchAllBookings(
  filter: { facilityId: string; reference: string },
  page: number,
  signal: AbortSignal,
): Promise<Page<Reservation>> {
  const query = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
  if (filter.facilityId) query.set('facilityId', filter.facilityId);
  if (filter.reference) query.set('reference', filter.reference);
  return callApi(`/admin/bookings?${query.toString()}`, pageOf(reservation), { signal });
}

export interface Occupancy {
  facilityId: string;
  name: string;
  slotCount: number;
  outOfService: number;
  occupiedNow: number;
  upcoming: number;
}
export async function fetchOccupancy(signal: AbortSignal): Promise<Occupancy[]> {
  const occupancy = record<Occupancy>({
    facilityId: text,
    name: text,
    slotCount: number,
    outOfService: number,
    occupiedNow: number,
    upcoming: number,
  });
  return (await callApi('/admin/occupancy', pageOf(occupancy), { signal })).data;
}
