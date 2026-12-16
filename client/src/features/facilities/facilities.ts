import { callApi } from '../../services/api';
import {
  absentAsNull,
  boolean,
  type Decoder,
  list,
  nullable,
  number,
  oneOf,
  record,
  text,
} from '../../services/decode';

export const VEHICLE_TYPES = [
  'TWO_WHEELER',
  'THREE_WHEELER',
  'CAR',
  'VAN',
  'BUS',
  'TRUCK',
] as const;
export type VehicleType = (typeof VEHICLE_TYPES)[number];
export const COVER_TYPES = ['COVERED', 'OPEN'] as const;
export type CoverType = (typeof COVER_TYPES)[number];
export const CATEGORIES = [
  'AIRPORT',
  'RAILWAY_STATION',
  'METRO_STATION',
  'IT_PARK',
  'SHOPPING',
  'COMMERCIAL',
  'RESIDENTIAL',
  'OTHER',
] as const;
export type Category = (typeof CATEGORIES)[number];
export const FEATURES = [
  'CCTV',
  'SECURITY_GUARD',
  'GATED_ENTRY',
  'RAMP',
  'LIFT',
  'ACCESSIBLE_TOILET',
] as const;
export type Feature = (typeof FEATURES)[number];
export const SLOT_TYPES = ['STANDARD', 'ACCESSIBLE', 'EV'] as const;
export type SlotType = (typeof SLOT_TYPES)[number];
export const ALL_DAY_MINUTES = 24 * 60;

export interface Floor {
  level: number;
  name: string;
}
export interface Rate {
  vehicleType: VehicleType;
  hourlyPaise: number;
  dailyPaise: number;
  /** Null where parking by the month is not offered. */
  monthlyPaise: number | null;
}
export interface Peak {
  startsAtMinute: number;
  endsAtMinute: number;
  extraPercent: number;
}
export interface Metro {
  station: string;
  distanceMeters: number;
}

/** What an administrator can set. */
export interface FacilityDetails {
  name: string;
  status: 'ACTIVE' | 'INACTIVE';
  locality: string;
  address: string;
  pinCode: string;
  latitude: number;
  longitude: number;
  landmarks: string[];
  metro: Metro | null;
  opensAtMinute: number;
  closesAtMinute: number;
  category: Category;
  description: string;
  cover: CoverType;
  features: Feature[];
  rates: Rate[];
  peak: Peak | null;
  evFeePaise: number;
  floors: Floor[];
}

export interface Facility extends FacilityDetails {
  id: string;
  isDemo: boolean;
  /** In a straight line from the place that was asked about. */
  distanceMeters: number | null;
  /** For the time that was asked about, if any. */
  freeSlotCount: number | null;
  slotCount: number;
  hasEvCharging: boolean;
}

export interface Slot {
  id: string;
  code: string;
  type: SlotType;
  vehicleType: VehicleType;
  availability: 'AVAILABLE' | 'RESERVED' | 'UNAVAILABLE';
}

export interface FloorAvailability extends Floor {
  slots: Slot[];
}

export interface TimeWindow {
  startAt: Date;
  endAt: Date;
}

export const facility = record<Facility>({
  id: text,
  name: text,
  isDemo: boolean,
  status: oneOf(['ACTIVE', 'INACTIVE']),
  locality: text,
  address: text,
  pinCode: text,
  latitude: number,
  longitude: number,
  landmarks: list(text),
  metro: nullable(record<Metro>({ station: text, distanceMeters: number })),
  opensAtMinute: number,
  closesAtMinute: number,
  category: oneOf(CATEGORIES),
  description: text,
  cover: oneOf(COVER_TYPES),
  features: list(oneOf(FEATURES)),
  rates: list(
    record<Rate>({
      vehicleType: oneOf(VEHICLE_TYPES),
      hourlyPaise: number,
      dailyPaise: number,
      monthlyPaise: nullable(number),
    }),
  ),
  peak: nullable(
    record<Peak>({ startsAtMinute: number, endsAtMinute: number, extraPercent: number }),
  ),
  evFeePaise: number,
  floors: list(record<Floor>({ level: number, name: text })),
  distanceMeters: nullable(number),
  freeSlotCount: absentAsNull(number),
  slotCount: number,
  hasEvCharging: boolean,
});

export interface Page<T> {
  data: T[];
  total: number;
}

/** Checks a list answer, keeping how many there are in all. */
export const pageOf =
  <T>(item: Decoder<T>): Decoder<Page<T>> =>
  (value) => {
    const { data, meta } = record<{ data: T[]; meta: { total: number } }>({
      data: list(item),
      meta: record<{ total: number }>({ total: number }),
    })(value);
    return { data, total: meta.total };
  };

export const dataOf =
  <T>(item: Decoder<T>): Decoder<T> =>
  (value) =>
    record<{ data: T }>({ data: item })(value).data;

export function searchFacilities(query: string, signal: AbortSignal): Promise<Page<Facility>> {
  return callApi(`/facilities?${query}`, pageOf(facility), { signal });
}

export function fetchFacility(id: string, signal: AbortSignal): Promise<Facility> {
  return callApi(`/facilities/${encodeURIComponent(id)}`, dataOf(facility), { signal });
}

export interface Locality {
  name: string;
  facilityCount: number;
}

export async function fetchLocalities(signal: AbortSignal): Promise<Locality[]> {
  const locality = record<Locality>({ name: text, facilityCount: number });
  return (await callApi('/localities', pageOf(locality), { signal })).data;
}

const toQuery = ({ startAt, endAt }: TimeWindow) =>
  new URLSearchParams({ startAt: startAt.toISOString(), endAt: endAt.toISOString() });

const floorAvailability = record<FloorAvailability>({
  level: number,
  name: text,
  slots: list(
    record<Slot>({
      id: text,
      code: text,
      type: oneOf(SLOT_TYPES),
      vehicleType: oneOf(VEHICLE_TYPES),
      availability: oneOf(['AVAILABLE', 'RESERVED', 'UNAVAILABLE']),
    }),
  ),
});

export async function fetchAvailability(
  facilityId: string,
  window: TimeWindow,
  signal: AbortSignal,
): Promise<FloorAvailability[]> {
  const answer = dataOf(
    record<{ floors: FloorAvailability[] }>({ floors: list(floorAvailability) }),
  );
  const path = `/facilities/${facilityId}/availability?${toQuery(window).toString()}`;
  return (await callApi(path, answer, { signal })).floors;
}

export interface PriceLine {
  kind: 'HOURLY' | 'PEAK' | 'DAILY' | 'EV_CHARGING';
  minutes: number;
  ratePaise: number;
  amountPaise: number;
}
export interface Price {
  lines: PriceLine[];
  totalPaise: number;
}
export interface Quote extends Price {
  isOpen: boolean;
}

const lines = list(
  record<PriceLine>({
    kind: oneOf(['HOURLY', 'PEAK', 'DAILY', 'EV_CHARGING']),
    minutes: number,
    ratePaise: number,
    amountPaise: number,
  }),
);
export const price = record<Price>({ lines, totalPaise: number });

export function fetchQuote(
  facilityId: string,
  slotId: string,
  window: TimeWindow,
  signal: AbortSignal,
): Promise<Quote> {
  const query = toQuery(window);
  query.set('slotId', slotId);
  const answer = dataOf(record<Quote>({ lines, totalPaise: number, isOpen: boolean }));
  return callApi(`/facilities/${facilityId}/quote?${query.toString()}`, answer, { signal });
}
