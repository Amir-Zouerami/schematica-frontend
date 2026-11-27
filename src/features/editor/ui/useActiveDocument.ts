import { useQuery, useQueryClient } from '@tanstack/react-query';

import { editorKeys, getActiveDocument } from '@/features/editor/api/editorApi';
import { invalidateDocument } from '@/features/editor/api/invalidateDocument';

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

  return { document, refresh: () => invalidateDocument(queryClient, projectId) };
}
