import { z } from 'zod';

import {
  instant,
  isOrderedWindow,
  objectId,
  orderedWindowError,
  pagination,
} from '../../utils/validate.js';
import {
  CATEGORIES,
  COVER_TYPES,
  FACILITY_STATUS,
  FEATURES,
  VEHICLE_TYPES,
} from './facility.model.js';

const DAY_MINUTES = 24 * 60;
const MAX_PAISE = 1_000_000;
const MAX_MONTHLY_PAISE = 100 * MAX_PAISE;

const oneOf = (values) => z.enum(values, { error: `must be one of ${values.join(', ')}` });
const textOf = (min, max) =>
  z
    .string({ error: 'is required' })
    .trim()
    .min(min, { error: `must have at least ${min} characters` })
    .max(max, { error: `must have at most ${max} characters` });
const wholeNumber = (min, max) =>
  z
    .number({ error: 'must be a number' })
    .int({ error: 'must be a whole number' })
    .min(min, { error: `must be at least ${min}` })
    .max(max, { error: `must be at most ${max}` });
const uniqueBy = (key) => (items) => new Set(items.map(key)).size === items.length;

export const vehicleType = oneOf(VEHICLE_TYPES);

// Roughly the Bengaluru metropolitan area, which also catches swapped coordinates.
const latitude = z.coerce
  .number({ error: 'must be a latitude' })
  .min(12.6, { error: 'must be in Bengaluru' })
  .max(13.4, { error: 'must be in Bengaluru' });
const longitude = z.coerce
  .number({ error: 'must be a longitude' })
  .min(77.2, { error: 'must be in Bengaluru' })
  .max(78, { error: 'must be in Bengaluru' });

export const facilityBody = z
  .strictObject({
    name: textOf(3, 80),
    status: oneOf(Object.values(FACILITY_STATUS)),
    locality: textOf(2, 60),
    address: textOf(5, 200),
    pinCode: z
      .string({ error: 'is required' })
      .regex(/^56\d{4}$/, { error: 'must be a Bengaluru PIN code, such as 560001' }),
    latitude,
    longitude,
    landmarks: z.array(textOf(2, 80)).max(6),
    metro: z
      .strictObject({ station: textOf(2, 80), distanceMeters: wholeNumber(0, 50_000) })
      .nullable(),
    opensAtMinute: wholeNumber(0, DAY_MINUTES - 15),
    closesAtMinute: wholeNumber(15, DAY_MINUTES),
    category: oneOf(CATEGORIES).default('OTHER'),
    description: z.string().trim().max(1_000).default(''),
    cover: oneOf(COVER_TYPES),
    features: z.array(oneOf(FEATURES)).max(FEATURES.length),
    rates: z
      .array(
        z.strictObject({
          vehicleType,
          hourlyPaise: wholeNumber(0, MAX_PAISE),
          dailyPaise: wholeNumber(0, MAX_PAISE),
          monthlyPaise: wholeNumber(0, MAX_MONTHLY_PAISE).nullable().default(null),
        }),
      )
      .min(1, { error: 'must have a rate for at least one vehicle type' })
      .refine(
        uniqueBy((rate) => rate.vehicleType),
        { error: 'must not repeat a vehicle type' },
      ),
    peak: z
      .strictObject({
        startsAtMinute: wholeNumber(0, DAY_MINUTES - 15),
        endsAtMinute: wholeNumber(15, DAY_MINUTES),
        extraPercent: wholeNumber(1, 300),
      })
      .refine((peak) => peak.startsAtMinute < peak.endsAtMinute, {
        error: 'must end after it starts',
      })
      .nullable(),
    evFeePaise: wholeNumber(0, MAX_PAISE),
    floors: z
      .array(z.strictObject({ level: wholeNumber(-5, 50), name: textOf(1, 40) }))
      .min(1, { error: 'must have at least one floor' })
      .max(20)
      .refine(
        uniqueBy((floor) => floor.level),
        { error: 'must not repeat a level' },
      ),
  })
  .refine((facility) => facility.opensAtMinute < facility.closesAtMinute, {
    path: ['closesAtMinute'],
    error: 'must be later than the opening time',
  });

const flag = z.enum(['true'], { error: 'must be true or left out' }).transform(() => true);
const paise = z.coerce.number({ error: 'must be a number' }).int().min(0).max(MAX_PAISE);

export const searchQuery = pagination
  .extend({
    q: z.string().trim().max(80).optional(),
    locality: z.string().trim().max(60).optional(),
    vehicleType: vehicleType.optional(),
    cover: oneOf(COVER_TYPES).optional(),
    hasEvCharging: flag.optional(),
    minHourlyPaise: paise.optional(),
    maxHourlyPaise: paise.optional(),
    isOpen24Hours: flag.optional(),
    openAtMinute: z.coerce
      .number()
      .int()
      .min(0)
      .max(DAY_MINUTES - 1)
      .optional(),
    features: z
      .string()
      .transform((value) => value.split(','))
      .pipe(z.array(oneOf(FEATURES)).max(FEATURES.length))
      .optional(),
    latitude: latitude.optional(),
    longitude: longitude.optional(),
    plan: oneOf(['HOURLY', 'MONTHLY']).default('HOURLY'),
    category: oneOf(CATEGORIES).optional(),
    hasAccessibleSlots: flag.optional(),
    maxDistanceMeters: z.coerce.number().int().min(100).max(50_000).optional(),
    startAt: instant.optional(),
    endAt: instant.optional(),
    isAvailable: flag.optional(),
    sort: oneOf(['name', 'price', 'priceDescending', 'distance', 'availability']).default('name'),
  })
  .refine((query) => (query.latitude === undefined) === (query.longitude === undefined), {
    path: ['longitude'],
    error: 'must be given together with latitude',
  })
  .refine(
    (query) =>
      query.latitude !== undefined ||
      (query.sort !== 'distance' && query.maxDistanceMeters === undefined),
    { path: ['latitude'], error: 'is needed to measure distances' },
  )
  .refine((query) => (query.startAt === undefined) === (query.endAt === undefined), {
    path: ['endAt'],
    error: 'must be given together with startAt',
  })
  .refine((query) => !query.startAt || isOrderedWindow(query), orderedWindowError)
  .refine(
    (query) => query.startAt !== undefined || (!query.isAvailable && query.sort !== 'availability'),
    { path: ['startAt'], error: 'is needed to check availability' },
  );

export const facilityParams = z.strictObject({ id: objectId });
