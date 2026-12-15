import { getJson, type HttpResponse } from '../../services/http';

export type ServerStatus =
  'ready' | 'databaseUnavailable' | 'serverUnreachable' | 'unexpectedResponse';

function read(value: unknown, ...path: string[]): unknown {
  return path.reduce<unknown>(
    (current, key) =>
      typeof current === 'object' && current !== null && key in current
        ? (current as Record<string, unknown>)[key]
        : undefined,
    value,
  );
}

/** Asks whether the server is ready. Never rejects: a failure is a status too. */
export async function fetchServerStatus(signal: AbortSignal): Promise<ServerStatus> {
  let response: HttpResponse;
  try {
    response = await getJson('/health/ready', signal);
  } catch {
    return 'serverUnreachable';
  }
  const { status, body } = response;
  if (status === 200 && read(body, 'data', 'status') === 'ready') return 'ready';
  if (status === 503 && read(body, 'error', 'code') === 'SERVICE_UNAVAILABLE') {
    return 'databaseUnavailable';
  }
  return 'unexpectedResponse';
}
