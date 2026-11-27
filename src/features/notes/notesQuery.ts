import { queryOptions } from '@tanstack/react-query';

import type {
  CollaborationGateway,
  RequestTarget,
} from '@/entities/collaboration/collaborationGateway';

export const notesQuery = (
  collaboration: CollaborationGateway,
  projectId: string,
  target: RequestTarget,
) =>
  queryOptions({
    queryKey: ['notes', projectId, target.method, target.path] as const,
    queryFn: ({ signal }) => collaboration.notes(projectId, target, signal),
  });
