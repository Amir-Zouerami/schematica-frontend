import { queryOptions } from '@tanstack/react-query';

import type {
  CollaborationGateway,
  RequestTarget,
} from '@/entities/collaboration/collaborationGateway';

import { queryKeys } from '@/shared/api/queryKeys';

export const notesQuery = (
  collaboration: CollaborationGateway,
  projectId: string,
  target: RequestTarget,
) =>
  queryOptions({
    queryKey: queryKeys.notes(projectId, target.method, target.path),
    queryFn: ({ signal }) => collaboration.notes(projectId, target, signal),
  });
