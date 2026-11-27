import { queryOptions } from '@tanstack/react-query';

import type { ApiModel } from '@/entities/api-document/model/types';
import type { DocumentGateway, RawDocument } from '@/entities/document/documentGateway';

import { readDocument } from '@/entities/api-document/model/readDocument';
import { queryKeys } from '@/shared/api/queryKeys';

export interface ProjectDocument extends RawDocument {
  model: ApiModel;
}

/** The project's document with its requests read out of it, or null while there is none. */
export const documentQuery = (documents: DocumentGateway, projectId: string) =>
  queryOptions({
    queryKey: queryKeys.document(projectId),
    async queryFn({ signal }): Promise<ProjectDocument | null> {
      const current = await documents.current(projectId, signal);
      return current === null ? null : { ...current, model: readDocument(current.document) };
    },
  });
