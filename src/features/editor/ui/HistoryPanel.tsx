import { useMutation, useQuery } from '@tanstack/react-query';
import { History } from 'lucide-react';

import { editorKeys, listRevisions, restoreRevision } from '@/features/editor/api/editorApi';
import { WriteError } from '@/features/editor/ui/WriteError';
import { describeError } from '@/shared/api/errors';
import { formatDateTime } from '@/shared/lib/formatDate';
import { Alert } from '@/shared/ui/alert';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';

interface HistoryPanelProps {
  projectId: string;
  etag: string;
  currentRevision: number;
  onSaved: () => Promise<void>;
}

export function HistoryPanel({ projectId, etag, currentRevision, onSaved }: HistoryPanelProps) {
  const revisions = useQuery({
    queryKey: editorKeys.revisions(projectId),
    queryFn: ({ signal }) => listRevisions(projectId, signal),
  });
  const restore = useMutation({
    mutationFn: (revision: number) => restoreRevision(projectId, etag, revision),
    onSuccess: onSaved,
    onError: onSaved,
  });

  if (revisions.isError) return <Alert tone="danger">{describeError(revisions.error)}</Alert>;

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        Restoring an earlier revision saves it as a new one, so nothing is lost.
      </p>
      <WriteError error={restore.error} />
      {restore.isSuccess ? <Alert tone="success">Restored as a new revision.</Alert> : null}
      <ul className="divide-y rounded-xl border text-sm">
        {revisions.data?.map((revision) => (
          <li
            key={revision.revision}
            className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"
          >
            <div className="min-w-0">
              <p className="flex items-center gap-2 font-medium">
                <History className="size-4 text-muted-foreground" />
                Revision {revision.revision}
                {revision.revision === currentRevision ? <Badge>current</Badge> : null}
              </p>
              <p className="text-xs text-muted-foreground" dir="auto">
                {revision.title} v{revision.version} · {revision.operationCount} operations ·{' '}
                {formatDateTime(revision.createdAt)}
              </p>
            </div>
            {revision.revision !== currentRevision ? (
              <Button
                variant="outline"
                size="sm"
                disabled={restore.isPending}
                onClick={() => {
                  if (window.confirm(`Restore revision ${revision.revision}?`))
                    restore.mutate(revision.revision);
                }}
              >
                Restore
              </Button>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
