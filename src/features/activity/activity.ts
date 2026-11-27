import { infiniteQueryOptions } from '@tanstack/react-query';

import type { Activity, CollaborationGateway } from '@/entities/collaboration/collaborationGateway';

import { queryKeys } from '@/shared/api/queryKeys';

/** The project's audit events, newest first. */
export const activityQuery = (collaboration: CollaborationGateway, projectId: string) =>
  infiniteQueryOptions({
    queryKey: queryKeys.activity(projectId),
    queryFn: async ({ pageParam, signal }) => {
      const page = await collaboration.activity(projectId, pageParam, signal);
      // Edit locks come and go with every opened editor and change nothing worth reading about.
      return { ...page, items: page.items.filter((e) => !e.action.startsWith('collaboration.')) };
    },
    initialPageParam: 1,
    getNextPageParam: (last) => (last.meta.page < last.meta.totalPages ? last.meta.page + 1 : null),
  });

/** Whether an event is about one request, under its current or its previous location. */
export function concernsRequest(event: Activity, method: string, path: string): boolean {
  const { metadata } = event;
  return metadata['path'] === path && metadata['method'] === method;
}

export const revisionOf = (event: Activity) => {
  const revision = event.metadata['revision'];
  return typeof revision === 'number' ? revision : null;
};
