import type { JsonValue } from '@/shared/types/json';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface ApiHeaders {
  etag: string | null;
  requestId: string | null;
  contract: string | null;
  version: string | null;
}

export interface ApiResult<TData> {
  data: TData;
  headers: ApiHeaders;
  status: number;
}

export interface ApiRequestOptions {
  method?: HttpMethod;
  body?: JsonValue;
  headers?: Record<string, string>;
  query?: Record<string, string | number | boolean | undefined>;
  signal?: AbortSignal | undefined;
  /** Lets the request finish after the page has been closed. */
  keepalive?: boolean;
}

/** Writes to the active API document must say which revision they were based on. */
export interface EtagMutationOptions extends Omit<ApiRequestOptions, 'method'> {
  method: Extract<HttpMethod, 'POST' | 'PUT' | 'PATCH' | 'DELETE'>;
  etag: string;
}
