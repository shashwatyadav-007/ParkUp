import { describe, expect, it } from 'vitest';

import { isOpenDuring } from '../facilities/openingHours.js';
import { quote } from './quote.js';

const facility = {
  timeZone: 'Asia/Kolkata',
  rates: [
    { vehicleType: 'CAR', hourlyPaise: 4000, dailyPaise: 30000 },
    { vehicleType: 'TWO_WHEELER', hourlyPaise: 1500, dailyPaise: 10000 },
  ],
  peak: { startsAtMinute: 17 * 60, endsAtMinute: 21 * 60, extraPercent: 25 },
  evFeePaise: 8000,
};
const car = { vehicleType: 'CAR', type: 'STANDARD' };
// Local times in Bengaluru, which the server must not read in its own time zone.
const at = (time, day = '01') => new Date(`2030-03-${day}T${time}:00+05:30`);
const price = (startAt, endAt, slot = car, changes = {}) =>
  quote({ facility: { ...facility, ...changes }, slot, startAt, endAt });

describe('quote', () => {
  it('charges the hourly rate, also for part of an hour', () => {
    expect(price(at('10:00'), at('11:30'))).toEqual({
      currency: 'INR',
      lines: [{ kind: 'HOURLY', minutes: 90, ratePaise: 4000, amountPaise: 6000 }],
      totalPaise: 6000,
    });
  });

  it('shows the peak period as a line of its own', () => {
    expect(price(at('16:00'), at('18:00'))).toMatchObject({
      lines: [
        { kind: 'HOURLY', minutes: 60, amountPaise: 4000 },
        { kind: 'PEAK', minutes: 60, ratePaise: 5000, amountPaise: 5000 },
      ],
      totalPaise: 9000,
    });
    expect(price(at('18:00'), at('19:00')).lines.map(({ kind }) => kind)).toEqual(['PEAK']);
    expect(price(at('21:00'), at('22:00')).lines.map(({ kind }) => kind)).toEqual(['HOURLY']);
  });

  it('finds the peak period again after midnight', () => {
    const morning = { startsAtMinute: 60, endsAtMinute: 120, extraPercent: 25 };
    const { lines } = price(at('23:00'), at('02:00', '02'), car, { peak: morning });
    expect(lines.map(({ kind, minutes }) => [kind, minutes])).toEqual([
      ['HOURLY', 120],
      ['PEAK', 60],
    ]);
  });

  it('never charges more than the daily rate', () => {
    expect(price(at('08:00'), at('08:00', '02'))).toMatchObject({
      lines: [{ kind: 'DAILY', minutes: 1440, ratePaise: 30000, amountPaise: 30000 }],
      totalPaise: 30000,
    });
  });

  it('adds the charging fee only for an EV slot', () => {
    const { lines, totalPaise } = price(at('10:00'), at('11:00'), { ...car, type: 'EV' });
    expect(lines.at(-1)).toMatchObject({ kind: 'EV_CHARGING', amountPaise: 8000 });
    expect(totalPaise).toBe(12000);
  });

  it('uses the rate of the vehicle type, and has no price without one', () => {
    const slot = { vehicleType: 'TWO_WHEELER', type: 'STANDARD' };
    expect(price(at('10:00'), at('12:00'), slot).totalPaise).toBe(3000);
    expect(price(at('10:00'), at('12:00'), slot, { rates: [facility.rates[0]] })).toBeNull();
  });
});

describe('isOpenDuring', () => {
  const day = { opensAtMinute: 8 * 60, closesAtMinute: 22 * 60, timeZone: 'Asia/Kolkata' };
  it.each([
    ['inside the hours', at('08:00'), at('22:00'), true],
    ['starting early', at('07:45'), at('09:00'), false],
    ['ending late', at('21:00'), at('22:15'), false],
    ['crossing midnight', at('21:00'), at('09:00', '02'), false],
  ])('decides a window %s', (_case, startAt, endAt, expected) => {
    expect(isOpenDuring(day, { startAt, endAt })).toBe(expected);
  });
  it('is always open from midnight to midnight', () => {
    const always = { ...day, opensAtMinute: 0, closesAtMinute: 1440 };
    expect(isOpenDuring(always, { startAt: at('23:00'), endAt: at('05:00', '02') })).toBe(true);
  });
});
