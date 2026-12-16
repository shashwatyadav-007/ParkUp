import {
  CATEGORIES,
  type Category,
  COVER_TYPES,
  type CoverType,
  type Feature,
  FEATURES,
  VEHICLE_TYPES,
  type VehicleType,
} from './facilities';
import { PLACES } from './localities';
import { toWindow, type WindowChoice } from './windowChoice';

const SORTS = ['name', 'price', 'priceDescending', 'distance', 'availability'] as const;
export type Sort = (typeof SORTS)[number];
const PLANS = ['HOURLY', 'MONTHLY'] as const;

/** What the search form holds. Empty strings mean that a filter is not used. */
export interface SearchChoice {
  text: string;
  locality: string;
  plan: (typeof PLANS)[number];
  vehicleType: VehicleType | '';
  category: Category | '';
  cover: CoverType | '';
  minRupees: string;
  maxRupees: string;
  openAtMinute: string;
  isOpen24Hours: boolean;
  hasEvCharging: boolean;
  hasAccessibleSlots: boolean;
  features: Feature[];
  sort: Sort;
  /** Where distances are measured from. */
  origin: { name: string; latitude: number; longitude: number } | null;
  maxDistanceMeters: string;
  /** The time for which free slots are counted. */
  when: WindowChoice | null;
  onlyFree: boolean;
}

export const NO_FILTERS: SearchChoice = {
  text: '',
  locality: '',
  plan: 'HOURLY',
  vehicleType: '',
  category: '',
  cover: '',
  minRupees: '',
  maxRupees: '',
  openAtMinute: '',
  isOpen24Hours: false,
  hasEvCharging: false,
  hasAccessibleSlots: false,
  features: [],
  sort: 'name',
  origin: null,
  maxDistanceMeters: '',
  when: null,
  onlyFree: false,
};

/** Sorting that needs a place or a time falls back to the name without it. */
function usableSort({ sort, origin, when }: SearchChoice): Sort {
  if (sort === 'distance' && !origin) return 'name';
  if (sort === 'availability' && !when) return 'name';
  return sort;
}

/** The query of `GET /facilities`, which does all filtering and sorting. */
export function toSearchQuery(choice: SearchChoice): string {
  const query = new URLSearchParams({ limit: '100' });
  const add = (name: string, value: string) => {
    if (value !== '') query.set(name, value);
  };
  const toPaise = (rupees: string) => (rupees === '' ? '' : String(Number(rupees) * 100));
  add('q', choice.text.trim());
  add('locality', choice.locality);
  if (choice.plan === 'MONTHLY') query.set('plan', choice.plan);
  add('vehicleType', choice.vehicleType);
  add('category', choice.category);
  add('cover', choice.cover);
  add('minHourlyPaise', toPaise(choice.minRupees));
  add('maxHourlyPaise', toPaise(choice.maxRupees));
  add('openAtMinute', choice.openAtMinute);
  if (choice.isOpen24Hours) query.set('isOpen24Hours', 'true');
  if (choice.hasEvCharging) query.set('hasEvCharging', 'true');
  if (choice.hasAccessibleSlots) query.set('hasAccessibleSlots', 'true');
  add('features', choice.features.join(','));
  if (choice.origin) {
    query.set('latitude', String(choice.origin.latitude));
    query.set('longitude', String(choice.origin.longitude));
    add('maxDistanceMeters', choice.maxDistanceMeters);
  }
  const window = choice.when && toWindow(choice.when);
  if (window) {
    query.set('startAt', window.startAt.toISOString());
    query.set('endAt', window.endAt.toISOString());
    if (choice.onlyFree) query.set('isAvailable', 'true');
  }
  add('sort', usableSort(choice));
  return query.toString();
}

const pick = <T extends string>(options: readonly T[], value: string | null) =>
  options.find((option) => option === value);

/**
 * Reads a choice from the page's address, so that a search can be shared and the browser's
 * back button returns to it. Anything that it does not know is left out.
 */
export function fromAddress(search: string): SearchChoice {
  const query = new URLSearchParams(search);
  const get = (name: string) => query.get(name) ?? '';
  const isSet = (name: string) => query.get(name) === 'true';
  const digits = (name: string) => (/^\d{1,5}$/.test(get(name)) ? get(name) : '');
  const [date = '', time = '', minutes = ''] = get('when').split(' ');
  const isTime = /^\d{4}-\d\d-\d\d \d\d:\d\d \d{2,4}$/.test(get('when'));
  return {
    text: get('q').slice(0, 80),
    locality: get('locality').slice(0, 60),
    plan: pick(PLANS, get('plan')) ?? 'HOURLY',
    vehicleType: pick(VEHICLE_TYPES, get('vehicle')) ?? '',
    category: pick(CATEGORIES, get('category')) ?? '',
    cover: pick(COVER_TYPES, get('cover')) ?? '',
    minRupees: digits('min'),
    maxRupees: digits('max'),
    openAtMinute: digits('open'),
    isOpen24Hours: isSet('always'),
    hasEvCharging: isSet('ev'),
    hasAccessibleSlots: isSet('accessible'),
    features: FEATURES.filter((feature) => get('features').split(',').includes(feature)),
    sort: pick(SORTS, get('sort')) ?? 'name',
    origin: PLACES.find(({ name }) => name === get('from')) ?? null,
    maxDistanceMeters: digits('within'),
    when: isTime ? { date, time, minutes: Number(minutes) } : null,
    onlyFree: isSet('free'),
  };
}

/** The address for a choice. The user's own position stays out of it. */
export function toAddress(choice: SearchChoice): string {
  const query = new URLSearchParams();
  const { when, origin } = choice;
  const isPlace = PLACES.some(({ name }) => name === origin?.name);
  const values: Record<string, string> = {
    q: choice.text.trim(),
    locality: choice.locality,
    plan: choice.plan === 'MONTHLY' ? choice.plan : '',
    vehicle: choice.vehicleType,
    category: choice.category,
    cover: choice.cover,
    min: choice.minRupees,
    max: choice.maxRupees,
    open: choice.openAtMinute,
    always: choice.isOpen24Hours ? 'true' : '',
    ev: choice.hasEvCharging ? 'true' : '',
    accessible: choice.hasAccessibleSlots ? 'true' : '',
    features: choice.features.join(','),
    sort: choice.sort === 'name' ? '' : choice.sort,
    from: isPlace && origin ? origin.name : '',
    within: choice.maxDistanceMeters,
    when: when ? `${when.date} ${when.time} ${String(when.minutes)}` : '',
    free: choice.onlyFree ? 'true' : '',
  };
  for (const [name, value] of Object.entries(values)) if (value) query.set(name, value);
  return query.size > 0 ? `/parking?${query.toString()}` : '/parking';
}
