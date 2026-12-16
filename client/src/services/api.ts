import { type Decoder, list, record, text } from './decode';
import { type HttpResponse, sendRequest } from './http';

export interface FieldError {
  field: string;
  message: string;
}

/** A refusal by the server, or a failure to get a usable answer from it. */
export class ApiError extends Error {
  /** A code from docs/API_SPECIFICATION.md, or one of the two below. */
  readonly code: string;

  /** Which fields the server refused, and why. */
  readonly details: FieldError[];

  constructor(code: string, message: string, details: FieldError[] = []) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.details = details;
  }
}

const NO_ANSWER = 'NO_ANSWER';
const UNEXPECTED_ANSWER = 'UNEXPECTED_ANSWER';

/** Whether the request may have been carried out, so that it can only be repeated as it was. */
export const isOutcomeUnknown = (error: ApiError) =>
  [NO_ANSWER, UNEXPECTED_ANSWER, 'RETRY_LATER', 'INTERNAL_ERROR'].includes(error.code);

export const toApiError = (error: unknown) =>
  error instanceof ApiError
    ? error
    : new ApiError(NO_ANSWER, 'The server did not answer. Check your connection and try again.');

interface ErrorBody {
  error: { code: string; message: string; details: FieldError[] };
}
const errorBody = record<ErrorBody>({
  error: record<ErrorBody['error']>({
    code: text,
    message: text,
    details: list(record<FieldError>({ field: text, message: text })),
  }),
});

interface ApiRequest {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  signal?: AbortSignal;
  headers?: Record<string, string>;
  body?: unknown;
}

// Shared, so that several requests without a session do not each create one.
let pendingSession: Promise<HttpResponse> | undefined;

function startSession() {
  pendingSession ??= sendRequest('/api/v1/session', { method: 'POST', withSession: true }).finally(
    () => {
      pendingSession = undefined;
    },
  );
  return pendingSession;
}

/**
 * Calls the API and checks the answer. A guest session is created when one is needed.
 *
 * @throws {ApiError}
 */
export async function callApi<T>(
  path: string,
  decode: Decoder<T>,
  request: ApiRequest = {},
): Promise<T> {
  const send = () => sendRequest(`/api/v1${path}`, { ...request, withSession: true });
  let response: HttpResponse;
  try {
    response = await send();
    if (response.status === 401) {
      await startSession();
      response = await send();
    }
  } catch (error) {
    throw toApiError(error);
  }

  const unexpected = () =>
    new ApiError(UNEXPECTED_ANSWER, 'The server sent an answer that ParkUp does not understand.');
  try {
    if (response.status >= 200 && response.status < 300) return decode(response.body);
    const { error } = errorBody(response.body);
    throw new ApiError(error.code, error.message, error.details);
  } catch (error) {
    throw error instanceof ApiError ? error : unexpected();
  }
}
