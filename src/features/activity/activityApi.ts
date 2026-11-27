import { infiniteQueryOptions } from '@tanstack/react-query';
import { z } from 'zod';

import { requestValidated } from '@/shared/api/apiClient';

const activitySchema = z.object({
  id: z.string(),
  action: z.string(),
  actor: z.object({ displayName: z.string().nullish() }),
  summary: z.string(),
  metadata: z.record(z.string(), z.unknown()),
  occurredAt: z.string(),
});
export type Activity = z.infer<typeof activitySchema>;

const pageSchema = z.object({
  items: z.array(activitySchema),
  meta: z.object({ page: z.number(), totalPages: z.number() }),
});

/** The project's audit events, newest first. */
export const activityQuery = (projectId: string) =>
  infiniteQueryOptions({
    queryKey: ['activity', projectId] as const,
    queryFn: async ({ pageParam, signal }) => {
      const { data } = await requestValidated(`/projects/${projectId}/activity`, pageSchema, {
        query: { page: pageParam, pageSize: 50 },
        signal,
      });
      // Edit locks come and go with every opened editor and change nothing worth reading about.
      return { ...data, items: data.items.filter((e) => !e.action.startsWith('collaboration.')) };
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
