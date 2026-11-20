import { useQuery, useQueryClient } from '@tanstack/react-query';

import { docsKeys } from '@/features/docs/api/docsApi';
import { editorKeys, getActiveDocument } from '@/features/editor/api/editorApi';

/**
 * The document being edited, with the ETag every write must carry. After a write the whole project
 * view is refreshed so the next edit starts from the new revision.
 */
export function useActiveDocument(projectId: string) {
  const queryClient = useQueryClient();
  const document = useQuery({
    queryKey: editorKeys.document(projectId),
    queryFn: ({ signal }) => getActiveDocument(projectId, signal),
  });

  async function refresh() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['editor', projectId] }),
      queryClient.invalidateQueries({ queryKey: ['docs', projectId] }),
      queryClient.invalidateQueries({ queryKey: docsKeys.overview(projectId) }),
    ]);
  }

  return { document, refresh };
}
