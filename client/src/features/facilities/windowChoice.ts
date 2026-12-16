import { fromIndianInputs, toClock, toIndianInputs } from '../../utils/time';
import type { TimeWindow } from './facilities';

const MINUTE_MS = 60_000;
const STEP_MINUTES = 15;

/** What the form holds: the date and time in Bengaluru, and a length. */
export interface WindowChoice {
  date: string;
  time: string;
  minutes: number;
}

export const START_TIMES = Array.from({ length: (24 * 60) / STEP_MINUTES }, (_, index) =>
  toClock(index * STEP_MINUTES),
);

export const DURATIONS = [30, 60, 120, 180, 240, 480, 720, 1440];

/** The first start at least one full step from now, for two hours. */
export function firstChoice(now: Date): WindowChoice {
  const step = STEP_MINUTES * MINUTE_MS;
  const start = new Date(Math.ceil((now.getTime() + step) / step) * step);
  return { ...toIndianInputs(start), minutes: 120 };
}

/** The window, or null if the date is incomplete. */
export function toWindow({ date, time, minutes }: WindowChoice): TimeWindow | null {
  const startAt = fromIndianInputs(date, time);
  if (Number.isNaN(startAt.getTime())) return null;
  return { startAt, endAt: new Date(startAt.getTime() + minutes * MINUTE_MS) };
}
