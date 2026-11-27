import type { z } from 'zod';

import type { ApiRequestOptions, ApiResult } from '@/shared/api/httpTypes';

export const apiPrefix = '/api/v3';

/** How the application talks to its server. Adapters depend on this, not on `fetch`. */
export interface HttpClient {
  /** The response body as it came; use `read` for typed data. */
  send(path: string, options?: ApiRequestOptions): Promise<ApiResult<unknown>>;
  /** Checks the response against its schema, so a server change fails with a clear message. */
  read<TData>(
    path: string,
    schema: z.ZodType<TData>,
    options?: ApiRequestOptions,
  ): Promise<ApiResult<TData>>;
  /** A binary response, such as a picture. */
  download(path: string, signal?: AbortSignal): Promise<Blob>;
}

/** The precondition header that stops a write from undoing a change nobody has seen. */
export const ifMatch = (etag: string) => ({ 'if-match': etag });
