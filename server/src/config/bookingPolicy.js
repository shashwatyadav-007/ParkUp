const MINUTE_MS = 60_000;
const DAY_MS = 24 * 60 * MINUTE_MS;

/** The values suggested in docs/BOOKING_RULES.md §7, which the owner has yet to confirm. */
export const bookingPolicy = Object.freeze({
  holdMs: 5 * MINUTE_MS,
  minDurationMs: 30 * MINUTE_MS,
  maxDurationMs: DAY_MS,
  maxAdvanceMs: 30 * DAY_MS,
  stepMs: 15 * MINUTE_MS,
  retryLimitMs: 3_000,
});
