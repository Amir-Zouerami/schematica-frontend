import type { ApiHeaders, ApiRequestOptions } from '@/shared/api/httpTypes';

import { ApiContractError, ApiError, NetworkError } from '@/shared/api/errors';
import { apiPrefix, type HttpClient } from '@/shared/api/httpClient';
import { isJsonValue } from '@/shared/types/json';

export interface FetchClientSettings {
  baseUrl: string;
  /** Supplies the bearer token for the current session, if any. */
  getToken: () => string | null;
  /** Called when the server rejects the current credentials, so the app can sign the user out. */
  onUnauthorized: () => void;
}

function readHeaders(response: Response): ApiHeaders {
  return {
    etag: response.headers.get('etag'),
    requestId: response.headers.get('x-request-id'),
    contract: response.headers.get('x-schematica-api-contract'),
    version: response.headers.get('x-schematica-version'),
  };
}

async function readBody(response: Response): Promise<unknown> {
  if (response.status === 204) return null;
  const text = await response.text();
  if (text.length === 0) return null;
  return (response.headers.get('content-type') ?? '').includes('application/json')
    ? (JSON.parse(text) as unknown)
    : text;
}

function toApiError(response: Response, body: unknown, headers: ApiHeaders) {
  const envelope: object = typeof body === 'object' && body !== null ? body : {};
  const message = 'message' in envelope ? envelope.message : undefined;
  const code = 'errorCode' in envelope ? envelope.errorCode : undefined;
  const details = 'details' in envelope ? envelope.details : undefined;

  return new ApiError(
    typeof message === 'string' && message.length > 0 ? message : statusMessage(response),
    {
      status: response.status,
      requestId: headers.requestId,
      code: typeof code === 'string' ? code : null,
      details: isJsonValue(details) ? details : null,
    },
  );
}

/** For an answer with no message of its own, such as a proxy's page when the server is down. */
function statusMessage(response: Response): string {
  switch (response.status) {
    case 502:
    case 503:
    case 504:
      return `The Schematica server is not answering (${response.status}). Try again in a moment.`;
    case 413:
      return 'That is too large for the server to accept.';
    case 429:
      return 'Too many requests. Wait a moment, then try again.';
    default:
      return `The server refused the request (${`${response.status} ${response.statusText}`.trim()}).`;
  }
}

export function createFetchHttpClient(settings: FetchClientSettings): HttpClient {
  const buildUrl = (path: string, query: ApiRequestOptions['query']) => {
    const url = `${settings.baseUrl.replace(/\/$/, '')}${apiPrefix}${path}`;
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query ?? {})) {
      if (value !== undefined) params.set(key, String(value));
    }
    const search = params.toString();
    return search === '' ? url : `${url}?${search}`;
  };

  const request = async (path: string, options: ApiRequestOptions) => {
    const headers = new Headers(options.headers);
    const token = settings.getToken();
    if (token !== null) headers.set('authorization', `Bearer ${token}`);
    if (options.body !== undefined) headers.set('content-type', 'application/json');
    const init: RequestInit = { method: options.method ?? 'GET', headers };
    if (options.body !== undefined) init.body = JSON.stringify(options.body);
    if (options.signal !== undefined) init.signal = options.signal;
    if (options.keepalive === true) init.keepalive = true;

    let response: Response;
    try {
      response = await fetch(buildUrl(path, options.query), init);
    } catch (failure) {
      // A request that was cancelled on purpose is not a failure to report.
      if (options.signal?.aborted === true) throw failure;
      throw new NetworkError();
    }
    if (!response.ok) {
      // A late answer to an earlier session's request must not end the current one.
      if (response.status === 401 && token !== null && token === settings.getToken()) {
        settings.onUnauthorized();
      }
      throw toApiError(response, await readBody(response), readHeaders(response));
    }
    return response;
  };

  const send: HttpClient['send'] = async (path, options = {}) => {
    const response = await request(path, options);
    return {
      data: await readBody(response),
      headers: readHeaders(response),
      status: response.status,
    };
  };

  return {
    send,
    async read(path, schema, options) {
      const result = await send(path, options);
      const parsed = schema.safeParse(result.data);
      if (!parsed.success) throw new ApiContractError(path, parsed.error.message);
      return { ...result, data: parsed.data };
    },
    async download(path, signal) {
      return (await request(path, signal === undefined ? {} : { signal })).blob();
    },
  };
}
