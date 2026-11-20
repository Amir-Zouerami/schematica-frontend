import type { z } from 'zod';

import { requestValidated } from '@/shared/api/apiClient';
import type { ApiResult, EtagMutationOptions } from '@/shared/api/httpTypes';

/**
 * Centralizes active-document writes so no screen can forget the backend's revision precondition.
 */
export function mutateWithEtag<TData>(
  path: string,
  schema: z.ZodType<TData>,
  { etag, headers, ...options }: EtagMutationOptions,
): Promise<ApiResult<TData>> {
  return requestValidated(path, schema, { ...options, headers: { ...headers, 'if-match': etag } });
}
