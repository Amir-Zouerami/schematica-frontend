import type { z } from 'zod';

import type { ApiHeaders, ApiRequestOptions, ApiResult } from '@/shared/api/httpTypes';

import { ApiContractError, ApiError } from '@/shared/api/errors';
import { appEnv } from '@/shared/config/env';
import { isJsonValue } from '@/shared/types/json';

const apiPrefix = '/api/v3';

interface ApiClientHooks {
  /** Supplies the bearer token for the current session, if any. */
  getToken: () => string | null;
  /** Called when the server rejects the current credentials, so the app can sign the user out. */
  onUnauthorized: () => void;
}

let hooks: ApiClientHooks = { getToken: () => null, onUnauthorized: () => undefined };

/** Wires the client to the session. Called once at startup so `shared` never imports app state. */
export function configureApiClient(next: ApiClientHooks) {
  hooks = next;
}

function buildUrl(path: string, query: ApiRequestOptions['query']) {
  const base = appEnv.apiBaseUrl.replace(/\/$/, '');
  const url = `${base}${apiPrefix}${path.startsWith('/') ? path : `/${path}`}`;
  if (query === undefined) return url;

  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) params.set(key, String(value));
  }
  const search = params.toString();
  return search.length > 0 ? `${url}?${search}` : url;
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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function toApiError(response: Response, body: unknown, headers: ApiHeaders) {
  const envelope = isRecord(body) ? body : {};
  const message = envelope['message'];
  const code = envelope['errorCode'];
  const details = envelope['details'];

  return new ApiError(
    typeof message === 'string' && message.length > 0
      ? message
      : `${response.status} ${response.statusText}`,
    {
      status: response.status,
      requestId: headers.requestId,
      code: typeof code === 'string' ? code : null,
      details: isJsonValue(details) ? details : null,
    },
  );
}

/** Sends a request and returns the untouched body. Prefer `requestValidated` for typed data. */
export async function apiRequest(
  path: string,
  options: ApiRequestOptions = {},
): Promise<ApiResult<unknown>> {
  const headers = new Headers(options.headers);
  const token = hooks.getToken();
  if (token !== null) headers.set('authorization', `Bearer ${token}`);
  if (options.body !== undefined) headers.set('content-type', 'application/json');

  const init: RequestInit = { method: options.method ?? 'GET', headers };
  if (options.body !== undefined) init.body = JSON.stringify(options.body);
  if (options.signal !== undefined) init.signal = options.signal;

  const response = await fetch(buildUrl(path, options.query), init);
  const responseHeaders = readHeaders(response);
  const body = await readBody(response);

  if (!response.ok) {
    if (response.status === 401 && token !== null) hooks.onUnauthorized();
    throw toApiError(response, body, responseHeaders);
  }
  return { data: body, headers: responseHeaders, status: response.status };
}

/**
 * Sends a request and checks the response against its schema, so a server change surfaces as one
 * clear contract error here instead of a confusing crash somewhere in the UI.
 */
export async function requestValidated<TData>(
  path: string,
  schema: z.ZodType<TData>,
  options: ApiRequestOptions = {},
): Promise<ApiResult<TData>> {
  const result = await apiRequest(path, options);
  const parsed = schema.safeParse(result.data);
  if (!parsed.success) throw new ApiContractError(path, parsed.error.message);
  return { ...result, data: parsed.data };
}
