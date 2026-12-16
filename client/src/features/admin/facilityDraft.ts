import { toClock, toMinute } from '../../utils/time';
import {
  type Facility,
  type FacilityDetails,
  VEHICLE_TYPES,
  type VehicleType,
} from '../facilities/facilities';

export const PERIODS = ['hourly', 'daily', 'monthly'] as const;
export type RateDraft = Record<(typeof PERIODS)[number], string>;

const ratesFrom = (rateOf: (type: VehicleType) => RateDraft) =>
  Object.fromEntries(VEHICLE_TYPES.map((type) => [type, rateOf(type)])) as FacilityDraft['rates'];

/** A facility as form fields hold it: text, with prices in rupees. */
export interface FacilityDraft extends Pick<
  FacilityDetails,
  | 'name'
  | 'status'
  | 'locality'
  | 'address'
  | 'pinCode'
  | 'category'
  | 'description'
  | 'cover'
  | 'features'
> {
  latitude: string;
  longitude: string;
  landmarks: string;
  metroStation: string;
  metroMeters: string;
  opensAt: string;
  closesAt: string;
  /** An empty hourly rate means that the vehicle type is not supported. */
  rates: Record<VehicleType, RateDraft>;
  peakFrom: string;
  peakTo: string;
  peakPercent: string;
  evFee: string;
  /** One floor per line, the lowest first. */
  floors: string;
}

export const NEW_FACILITY: FacilityDraft = {
  name: '',
  status: 'INACTIVE',
  locality: '',
  address: '',
  pinCode: '',
  latitude: '',
  longitude: '',
  landmarks: '',
  metroStation: '',
  metroMeters: '',
  opensAt: '00:00',
  closesAt: '24:00',
  category: 'OTHER',
  description: '',
  cover: 'COVERED',
  features: [],
  rates: ratesFrom(() => ({ hourly: '', daily: '', monthly: '' })),
  peakFrom: '',
  peakTo: '',
  peakPercent: '',
  evFee: '0',
  floors: 'Ground floor',
};

const toRupees = (paise: number) => String(paise / 100);
const toPaise = (rupees: string) => Math.round(Number(rupees) * 100);
const toLines = (text: string) =>
  text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

export function toDraft(facility: Facility): FacilityDraft {
  const { name, status, locality, address, pinCode, cover, features, metro, peak } = facility;
  const { category, description } = facility;
  const rateOf = (type: VehicleType) => {
    const rate = facility.rates.find(({ vehicleType }) => vehicleType === type);
    return {
      hourly: rate ? toRupees(rate.hourlyPaise) : '',
      daily: rate ? toRupees(rate.dailyPaise) : '',
      monthly: typeof rate?.monthlyPaise === 'number' ? toRupees(rate.monthlyPaise) : '',
    };
  };
  return {
    name,
    status,
    locality,
    address,
    pinCode,
    category,
    description,
    cover,
    features,
    latitude: String(facility.latitude),
    longitude: String(facility.longitude),
    landmarks: facility.landmarks.join('\n'),
    metroStation: metro?.station ?? '',
    metroMeters: metro ? String(metro.distanceMeters) : '',
    opensAt: toClock(facility.opensAtMinute),
    closesAt: toClock(facility.closesAtMinute),
    rates: ratesFrom(rateOf),
    peakFrom: peak ? toClock(peak.startsAtMinute) : '',
    peakTo: peak ? toClock(peak.endsAtMinute) : '',
    peakPercent: peak ? String(peak.extraPercent) : '',
    evFee: toRupees(facility.evFeePaise),
    floors: facility.floors.map((floor) => floor.name).join('\n'),
  };
}

/**
 * Turns the form into what the server expects, which checks it.
 *
 * @param current the facility being edited, whose floors keep their levels
 */
export function toDetails(draft: FacilityDraft, current?: Facility): FacilityDetails {
  const { name, status, locality, address, pinCode, category, description, cover, features } =
    draft;
  const levels = current?.floors.map(({ level }) => level) ?? [];
  const firstNew = levels.length > 0 ? Math.max(...levels) + 1 : 0;
  return {
    name,
    status,
    locality,
    address,
    pinCode,
    category,
    description,
    cover,
    features,
    latitude: Number(draft.latitude),
    longitude: Number(draft.longitude),
    landmarks: toLines(draft.landmarks),
    metro: draft.metroStation.trim()
      ? { station: draft.metroStation, distanceMeters: Number(draft.metroMeters) }
      : null,
    opensAtMinute: toMinute(draft.opensAt),
    closesAtMinute: toMinute(draft.closesAt),
    rates: VEHICLE_TYPES.filter((type) => draft.rates[type].hourly !== '').map((vehicleType) => ({
      vehicleType,
      hourlyPaise: toPaise(draft.rates[vehicleType].hourly),
      dailyPaise: toPaise(draft.rates[vehicleType].daily),
      monthlyPaise:
        draft.rates[vehicleType].monthly === '' ? null : toPaise(draft.rates[vehicleType].monthly),
    })),
    peak:
      draft.peakPercent === ''
        ? null
        : {
            startsAtMinute: toMinute(draft.peakFrom),
            endsAtMinute: toMinute(draft.peakTo),
            extraPercent: Number(draft.peakPercent),
          },
    evFeePaise: toPaise(draft.evFee),
    floors: toLines(draft.floors).map((floorName, index) => ({
      level: levels[index] ?? firstNew + index - levels.length,
      name: floorName,
    })),
  };
}
