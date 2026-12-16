import { localMinuteOf } from '../../utils/localTime.js';

const MINUTE_MS = 60_000;
const DAY_MINUTES = 24 * 60;

const costOf = (hourlyPaise, minutes) => Math.round((hourlyPaise * minutes) / 60);

/** How many minutes of a window fall into the daily peak period. */
function peakMinutesOf({ startMinute, minutes, peak }) {
  let total = 0;
  for (let day = 0; day * DAY_MINUTES < startMinute + minutes; day += 1) {
    const from = Math.max(startMinute, day * DAY_MINUTES + peak.startsAtMinute);
    const to = Math.min(startMinute + minutes, day * DAY_MINUTES + peak.endsAtMinute);
    total += Math.max(0, to - from);
  }
  return total;
}

/**
 * Estimates what a booking costs, line by line. Amounts are whole paise.
 *
 * Time is charged by the minute at the hourly rate, which is higher in the peak period.
 * If that comes to more than the daily rate, the daily rate is charged instead, once for
 * every 24 hours begun. An EV slot adds a fixed charging fee.
 *
 * @returns the estimate, or null if the facility has no rate for this kind of vehicle
 */
export function quote({ facility, slot, startAt, endAt }) {
  const rate = facility.rates.find(({ vehicleType }) => vehicleType === slot.vehicleType);
  if (!rate) return null;

  const minutes = (endAt - startAt) / MINUTE_MS;
  const { peak } = facility;
  const startMinute = localMinuteOf(startAt, facility.timeZone);
  const peakMinutes = peak ? peakMinutesOf({ startMinute, minutes, peak }) : 0;

  const lines = [];
  const addTime = (kind, lineMinutes, hourlyPaise) => {
    if (lineMinutes === 0) return;
    const amountPaise = costOf(hourlyPaise, lineMinutes);
    lines.push({ kind, minutes: lineMinutes, ratePaise: hourlyPaise, amountPaise });
  };
  addTime('HOURLY', minutes - peakMinutes, rate.hourlyPaise);
  if (peak) {
    const peakPaise = Math.round((rate.hourlyPaise * (100 + peak.extraPercent)) / 100);
    addTime('PEAK', peakMinutes, peakPaise);
  }

  const days = Math.ceil(minutes / DAY_MINUTES);
  const dailyPaise = rate.dailyPaise * days;
  if (sum(lines) > dailyPaise) {
    const daily = { kind: 'DAILY', minutes, ratePaise: rate.dailyPaise, amountPaise: dailyPaise };
    lines.splice(0, lines.length, daily);
  }
  if (slot.type === 'EV' && facility.evFeePaise > 0) {
    const { evFeePaise } = facility;
    lines.push({ kind: 'EV_CHARGING', minutes, ratePaise: evFeePaise, amountPaise: evFeePaise });
  }
  return { currency: 'INR', lines, totalPaise: sum(lines) };
}

const sum = (lines) => lines.reduce((total, { amountPaise }) => total + amountPaise, 0);
