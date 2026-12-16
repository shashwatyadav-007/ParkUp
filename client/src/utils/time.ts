// Every facility is in Bengaluru, and India has one time zone without daylight saving.
const OFFSET = '+05:30';
const OFFSET_MS = 330 * 60_000;

const twoDigits = (value: number) => String(value).padStart(2, '0');

/** The date and time on a clock in Bengaluru, as form fields hold them. */
export function toIndianInputs(date: Date): { date: string; time: string } {
  const shifted = new Date(date.getTime() + OFFSET_MS).toISOString();
  return { date: shifted.slice(0, 10), time: shifted.slice(11, 16) };
}

/** The moment that form fields mean in Bengaluru, wherever the browser is. */
export const fromIndianInputs = (date: string, time: string) =>
  new Date(`${date}T${time}:00${OFFSET}`);

export const toClock = (minute: number) =>
  `${twoDigits(Math.floor(minute / 60))}:${twoDigits(minute % 60)}`;

/** Minutes after midnight for `HH:MM`, where 24:00 is the end of the day. */
export function toMinute(clock: string): number {
  const [hours = 0, minutes = 0] = clock.split(':').map(Number);
  return hours * 60 + minutes;
}
