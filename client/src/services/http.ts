import { parseApiUrl } from '../config/apiUrl';

const apiUrl = parseApiUrl(import.meta.env.VITE_API_URL);
export const REQUEST_TIMEOUT_MS = 8_000;

export interface HttpResponse {
  status: number;
  /** Unchecked: confirm its shape before using it. Undefined if it was not JSON. */
  body: unknown;
}

/**
 * Sends a GET request to the server.
 *
 * @throws if there is no response: network failure, refused origin, timeout or abort
 */
export async function getJson(path: string, signal: AbortSignal): Promise<HttpResponse> {
  const response = await fetch(`${apiUrl}${path}`, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.any([signal, AbortSignal.timeout(REQUEST_TIMEOUT_MS)]),
  });
  const text = await response.text();
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    body = undefined;
  }
  return { status: response.status, body };
}
