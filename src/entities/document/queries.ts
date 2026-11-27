import { queryOptions } from '@tanstack/react-query';

import type { DocumentGateway } from '@/entities/document/documentGateway';

import { queryKeys } from '@/shared/api/queryKeys';

/** Always asked again, because any edit anywhere adds a revision. */
export const revisionsQuery = (documents: DocumentGateway, projectId: string) =>
  queryOptions({
    queryKey: queryKeys.revisions(projectId),
    queryFn: ({ signal }) => documents.revisions(projectId, signal),
    staleTime: 0,
  });
