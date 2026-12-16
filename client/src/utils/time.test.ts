import { describe, expect, it } from 'vitest';

import { contentFor } from '../i18n/language';
import { fromIndianInputs, toClock, toIndianInputs, toMinute } from './time';

describe('Indian time', () => {
  it('does not depend on the time zone of the browser', () => {
    const moment = new Date('2030-03-01T20:45:00Z');
    expect(toIndianInputs(moment)).toEqual({ date: '2030-03-02', time: '02:15' });
    expect(fromIndianInputs('2030-03-02', '02:15')).toEqual(moment);
    const { format } = contentFor('en', () => undefined);
    expect(format.moment(moment)).toBe('Saturday, 2 March 2030, 02:15');
  });

  it('handles the end of the day', () => {
    expect(toClock(1440)).toBe('24:00');
    expect(toMinute('24:00')).toBe(1440);
    expect(toMinute('07:30')).toBe(450);
  });
});

describe('money and distance', () => {
  const { format } = contentFor('en', () => undefined);
  it('shows rupees, with paise only where there are any', () => {
    expect(format.money(4000)).toBe('₹40');
    expect(format.money(12345600)).toBe('₹1,23,456');
    expect(format.money(5050)).toBe('₹50.50');
  });
  it('rounds distances, because they are approximate', () => {
    expect(format.distance(432)).toBe('450 m');
    expect(format.distance(2340)).toBe('2.3 km');
  });
});
