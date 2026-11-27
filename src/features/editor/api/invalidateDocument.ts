import type { QueryClient } from '@tanstack/react-query';

/** Refreshes every view derived from a project's active document after it changes. */
export async function invalidateDocument(queryClient: QueryClient, projectId: string) {
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: ['editor', projectId] }),
    queryClient.invalidateQueries({ queryKey: ['docs', projectId] }),
  ]);
}
