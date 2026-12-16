/** Checks one value from the network, and returns it typed or throws. */
export type Decoder<T> = (value: unknown) => T;

function fail(expected: string): never {
  throw new TypeError(`Unexpected data from the server: expected ${expected}.`);
}

export const text: Decoder<string> = (value) => (typeof value === 'string' ? value : fail('text'));

/** For answers without a body. */
export const nothing: Decoder<undefined> = () => undefined;

export const number: Decoder<number> = (value) =>
  typeof value === 'number' ? value : fail('a number');

export const boolean: Decoder<boolean> = (value) =>
  typeof value === 'boolean' ? value : fail('true or false');

export const date: Decoder<Date> = (value) => {
  const result = new Date(text(value));
  return Number.isNaN(result.getTime()) ? fail('a time') : result;
};

export const nullable =
  <T>(decode: Decoder<T>): Decoder<T | null> =>
  (value) =>
    value === null ? null : decode(value);

/** For fields that only some answers have. */
export const absentAsNull =
  <T>(decode: Decoder<T>): Decoder<T | null> =>
  (value) =>
    value === undefined || value === null ? null : decode(value);

export const oneOf =
  <const T extends string>(options: readonly T[]): Decoder<T> =>
  (value) =>
    options.find((option) => option === value) ?? fail(options.join(' or '));

export const list =
  <T>(decode: Decoder<T>): Decoder<T[]> =>
  (value) =>
    Array.isArray(value) ? value.map((item) => decode(item)) : fail('a list');

/** Keeps only the named fields, each checked by its own decoder. */
export const record =
  <T extends object>(fields: { [K in keyof T]: Decoder<T[K]> }): Decoder<T> =>
  (value) => {
    if (typeof value !== 'object' || value === null) return fail('an object');
    const source = value as Record<string, unknown>;
    return Object.fromEntries(
      Object.entries<Decoder<unknown>>(fields).map(([key, decode]) => [key, decode(source[key])]),
    ) as T;
  };
