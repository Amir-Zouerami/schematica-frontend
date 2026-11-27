import { queryOptions } from '@tanstack/react-query';
import { z } from 'zod';

import type { ApiModel } from '@/entities/api-document/model/types';

import { readDocument } from '@/entities/api-document/model/readDocument';
import { requestValidated } from '@/shared/api/apiClient';
import { isApiError } from '@/shared/api/errors';
import { isJsonValue, type JsonObject } from '@/shared/types/json';

const documentSchema = z.object({
  revision: z.number(),
  etag: z.string(),
  rawDocument: z.custom<JsonObject>(
    (value) => typeof value === 'object' && value !== null && isJsonValue(value),
  ),
});

export interface ProjectDocument {
  revision: number;
  /** Sent back as `If-Match`, so a write never overwrites a change nobody has seen. */
  etag: string;
  raw: JsonObject;
  model: ApiModel;
}

/** The project's document, or null while the project has none. */
async function getDocument(
  projectId: string,
  signal?: AbortSignal,
): Promise<ProjectDocument | null> {
  try {
    const { data } = await requestValidated(`/projects/${projectId}/api-document`, documentSchema, {
      signal,
    });
    return {
      revision: data.revision,
      etag: data.etag,
      raw: data.rawDocument,
      model: readDocument(data.rawDocument),
    };
  } catch (error) {
    if (isApiError(error) && error.status === 404) return null;
    throw error;
  }
}

export const documentQuery = (projectId: string) =>
  queryOptions({
    queryKey: ['api-document', projectId] as const,
    queryFn: ({ signal }) => getDocument(projectId, signal),
  });
