import { localMinuteOf } from '../../utils/localTime.js';

const MINUTE_MS = 60_000;
const DAY_MINUTES = 24 * 60;

/** Whether a facility is open for a whole window. */
export function isOpenDuring({ opensAtMinute, closesAtMinute, timeZone }, { startAt, endAt }) {
  if (opensAtMinute === 0 && closesAtMinute === DAY_MINUTES) return true;
  const startMinute = localMinuteOf(startAt, timeZone);
  return (
    startMinute >= opensAtMinute && startMinute + (endAt - startAt) / MINUTE_MS <= closesAtMinute
  );
}
