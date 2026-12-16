import { z } from 'zod';

import { AppError } from './AppError.js';

export const objectId = z.string().regex(/^[0-9a-f]{24}$/i, { error: 'must be an ID' });

/** An ISO 8601 time with its offset, as a Date. */
export const instant = z.iso
  .datetime({ offset: true, error: 'must be an ISO 8601 time with a time zone' })
  .transform((value) => new Date(value));

const wholeNumber = (fallback, max) =>
  z.coerce
    .number({ error: 'must be a number' })
    .int({ error: 'must be a whole number' })
    .min(1, { error: 'must be at least 1' })
    .max(max, { error: `must be at most ${max}` })
    .default(fallback);

export const pagination = z.strictObject({
  page: wholeNumber(1, 10_000),
  limit: wholeNumber(20, 100),
});

// An invalid time is reported by its own field, not here: comparing it is always false.
export const isOrderedWindow = ({ startAt, endAt }) => !(startAt >= endAt);
export const orderedWindowError = { path: ['endAt'], error: 'must be later than startAt' };

/**
 * Returns the checked input. Use only this result, never the original.
 *
 * @throws {AppError} VALIDATION_FAILED naming every invalid field
 */
export function validate(schema, input) {
  const result = schema.safeParse(input ?? {});
  if (result.success) return result.data;
  const details = result.error.issues.flatMap((issue) =>
    issue.code === 'unrecognized_keys'
      ? issue.keys.map((field) => ({ field, message: 'is not a known field' }))
      : [{ field: issue.path.join('.'), message: issue.message }],
  );
  throw new AppError('VALIDATION_FAILED', 400, 'Some of the information is not valid.', details);
}
