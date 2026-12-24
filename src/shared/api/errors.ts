import type { JsonValue } from '@/shared/types/json';

interface ApiErrorInit {
  status: number;
  requestId: string | null;
  code: string | null;
  details: JsonValue | null;
}

/** A failed API call, carrying the server's error envelope so screens can explain it. */
export class ApiError extends Error {
  readonly status: number;
  readonly requestId: string | null;
  readonly code: string | null;
  readonly details: JsonValue | null;

  constructor(message: string, init: ApiErrorInit) {
    super(message);
    this.name = 'ApiError';
    this.status = init.status;
    this.requestId = init.requestId;
    this.code = init.code;
    this.details = init.details;
  }
}

/** The request never got an answer: the server is down, or the network between is. */
export class NetworkError extends Error {
  constructor() {
    super('Cannot reach the Schematica server. Check your connection, then try again.');
    this.name = 'NetworkError';
  }
}

/** The server answered, but not in the shape this client understands. */
export class ApiContractError extends Error {
  constructor(
    readonly path: string,
    readonly problem: string,
  ) {
    super(
      'The server sent an answer this app does not understand. The app and the server may be ' +
        `different versions: reload the page, and update whichever is older. (${path})`,
    );
    this.name = 'ApiContractError';
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

/**
 * Turns any failure into text a person can act on. Validation failures list every problem the server
 * found, because "Bad Request" alone tells nobody what to fix.
 */
export function describeError(error: unknown): string {
  if (error instanceof ApiError) {
    const problems = Array.isArray(error.details)
      ? error.details.filter((detail): detail is string => typeof detail === 'string')
      : [];
    const text = problems.length > 0 ? problems.join('; ') : error.message;
    // A server fault is not the person's to fix, so what to quote when asking for help comes along.
    return error.status >= 500 && error.requestId !== null
      ? `${text} (request id ${error.requestId})`
      : text;
  }
  if (error instanceof Error) return error.message;
  return 'Something went wrong.';
}

/** True when a write was rejected because the document changed since it was loaded. */
export function isStaleWrite(error: unknown): boolean {
  return (
    error instanceof ApiError && (error.status === 412 || error.code === 'PRECONDITION_FAILED')
  );
}
