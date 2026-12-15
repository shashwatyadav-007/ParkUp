/**
 * Checks the server origin from VITE_API_URL.
 *
 * @throws {Error} if it is missing or is not an http(s) origin
 */
export function parseApiUrl(value: unknown): string {
  if (typeof value === 'string' && URL.canParse(value)) {
    const url = new URL(value);
    if (['http:', 'https:'].includes(url.protocol) && url.origin === value) return value;
  }
  throw new Error(
    'VITE_API_URL must be set to an http(s) origin with no path or trailing slash. ' +
      'Copy client/.env.example to client/.env.',
  );
}
