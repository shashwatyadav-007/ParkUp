import { parseApiUrl } from '../config/apiUrl';

const apiUrl = parseApiUrl(import.meta.env.VITE_API_URL);
export const REQUEST_TIMEOUT_MS = 8_000;

export interface HttpResponse {
  status: number;
  /** Unchecked: confirm its shape before using it. Undefined if it was not JSON. */
  body: unknown;
}

interface HttpRequest {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  signal?: AbortSignal | undefined;
  headers?: Record<string, string>;
  /** Sent as JSON. */
  body?: unknown;
  /** Sends and accepts the session cookie. */
  withSession?: boolean;
}

/**
 * Sends a request to the server.
 *
 * @throws if there is no response: network failure, refused origin, timeout or abort
 */
export async function sendRequest(
  path: string,
  { method = 'GET', signal, headers, body, withSession = false }: HttpRequest = {},
): Promise<HttpResponse> {
  const timeout = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
  const response = await fetch(`${apiUrl}${path}`, {
    method,
    headers: {
      Accept: 'application/json',
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...headers,
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    credentials: withSession ? 'include' : 'omit',
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
  });
  const text = await response.text();
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    parsed = undefined;
  }
  return { status: response.status, body: parsed };
}

/** Sends a GET request without the session. Throws as `sendRequest` does. */
export function getJson(path: string, signal: AbortSignal): Promise<HttpResponse> {
  return sendRequest(path, { signal });
}
