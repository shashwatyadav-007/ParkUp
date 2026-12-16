import { callApi } from '../../services/api';
import { boolean, date, nullable, oneOf, record, text } from '../../services/decode';
import {
  dataOf,
  type Page,
  pageOf,
  price,
  type Price,
  type TimeWindow,
  VEHICLE_TYPES,
} from '../facilities/facilities';
import type { VehicleDetails } from '../vehicles/vehicles';

export type ReservationStatus = 'HELD' | 'CONFIRMED' | 'CANCELLED' | 'EXPIRED';

export interface Reservation extends TimeWindow {
  id: string;
  status: ReservationStatus;
  holdExpiresAt: Date | null;
  createdAt: Date;
  /** Decided by the server, whose clock counts. */
  canConfirm: boolean;
  canCancel: boolean;
  /** These three are missing from bookings made before they existed. */
  reference: string | null;
  vehicle: VehicleDetails | null;
  price: Price | null;
  facility: { name: string; address: string; pinCode: string | null };
  slot: { id: string; code: string; floorName: string };
}

export const PAGE_SIZE = 10;
export const VIEWS = ['upcoming', 'past', 'cancelled'] as const;
export type View = (typeof VIEWS)[number];

export const reservation = record<Reservation>({
  id: text,
  status: oneOf(['HELD', 'CONFIRMED', 'CANCELLED', 'EXPIRED']),
  startAt: date,
  endAt: date,
  holdExpiresAt: nullable(date),
  createdAt: date,
  canConfirm: boolean,
  canCancel: boolean,
  reference: nullable(text),
  vehicle: nullable(
    record<VehicleDetails>({ registration: text, type: oneOf(VEHICLE_TYPES), model: text }),
  ),
  price: nullable(price),
  facility: record<Reservation['facility']>({
    name: text,
    address: text,
    pinCode: nullable(text),
  }),
  slot: record<Reservation['slot']>({ id: text, code: text, floorName: text }),
});
const one = dataOf(reservation);

export interface Wish extends TimeWindow {
  slotId: string;
  vehicleId: string;
}

/** Reserving again with the same key never creates a second reservation. */
export function reserveSlot(
  { slotId, vehicleId, startAt, endAt }: Wish,
  idempotencyKey: string,
): Promise<Reservation> {
  const request = {
    method: 'POST' as const,
    headers: { 'Idempotency-Key': idempotencyKey },
    body: { slotId, vehicleId, startAt: startAt.toISOString(), endAt: endAt.toISOString() },
  };
  return callApi('/reservations', one, request);
}

function act(id: string, action: 'confirm' | 'cancel') {
  return callApi(`/reservations/${id}/${action}`, one, { method: 'POST' });
}
export const confirmReservation = (id: string) => act(id, 'confirm');
export const cancelReservation = (id: string) => act(id, 'cancel');

export function fetchReservations(
  view: View,
  pageNumber: number,
  signal: AbortSignal,
): Promise<Page<Reservation>> {
  const query = new URLSearchParams({ view, page: String(pageNumber), limit: String(PAGE_SIZE) });
  return callApi(`/reservations?${query.toString()}`, pageOf(reservation), { signal });
}
