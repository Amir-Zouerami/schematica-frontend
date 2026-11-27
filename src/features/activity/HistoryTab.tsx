import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import type { ApiRequest } from '@/entities/api-document/model/types';
import type { Activity } from '@/entities/collaboration/collaborationGateway';

import { documentQuery, type ProjectDocument } from '@/entities/api-document/documentQuery';
import { rawOperationOf } from '@/entities/api-document/draft/readDraft';
import { useGateways } from '@/entities/gateways/gateways';
import { activityQuery, concernsRequest, revisionOf } from '@/features/activity/activity';
import { ChangelogList } from '@/features/activity/ChangelogList';
import { describeError, isStaleWrite } from '@/shared/api/errors';
import { ConfirmModal } from '@/shared/ui/porcelain/Modal';
import { toast } from '@/shared/ui/porcelain/toast';

interface HistoryTabProps {
  projectId: string;
  document: ProjectDocument;
  request: ApiRequest;
  canEdit: boolean;
}

/** What happened to this request, with the option to bring an earlier version of it back. */
export function HistoryTab({ projectId, document, request, canEdit }: HistoryTabProps) {
  const { collaboration, documents } = useGateways();
  const client = useQueryClient();
  const [restoring, setRestoring] = useState<number | null>(null);
  const activity = useInfiniteQuery(activityQuery(collaboration, projectId));
  const events = (activity.data?.pages.flatMap((page) => page.items) ?? []).filter((event) =>
    concernsRequest(event, request.method, request.path),
  );

  const restore = useMutation({
    // Only this request is brought back; the rest of the document stays as it is now.
    mutationFn: async (revision: number) => {
      const earlier = await documents.revision(projectId, revision);
      const operation = rawOperationOf(earlier, request.method, request.path);
      if (Object.keys(operation).length === 0) {
        throw new Error('That revision does not contain this request at its current path.');
      }
      await documents.updateOperation(projectId, document.etag, request, request, operation);
    },
    onSuccess: async (_, revision) => {
      setRestoring(null);
      await client.invalidateQueries({ queryKey: documentQuery(documents, projectId).queryKey });
      await client.invalidateQueries({
        queryKey: activityQuery(collaboration, projectId).queryKey,
      });
      toast(`Restored revision ${revision}`);
    },
    onError: () =>
      client.invalidateQueries({ queryKey: documentQuery(documents, projectId).queryKey }),
  });

  const restoreButton = (event: Activity) => {
    const revision = revisionOf(event);
    // The newest entry describes what is there now.
    if (!canEdit || revision === null || event.id === events[0]?.id) return null;
    return (
      <button
        type="button"
        className="link-button"
        onClick={() => {
          restore.reset();
          setRestoring(revision);
        }}
      >
        Restore this version
      </button>
    );
  };

  if (activity.isPending) return <p className="empty">Loading history…</p>;
  return (
    <>
      <ChangelogList
        events={events}
        empty="Nothing recorded for this request yet."
        action={restoreButton}
      />
      {activity.hasNextPage ? (
        <button type="button" className="link-button" onClick={() => void activity.fetchNextPage()}>
          Load older entries
        </button>
      ) : null}
      {restoring === null ? null : (
        <ConfirmModal
          title={`Restore revision ${restoring}?`}
          confirmLabel="Restore"
          pending={restore.isPending}
          error={
            restore.isError
              ? isStaleWrite(restore.error)
                ? 'The document changed meanwhile. Look again and retry.'
                : describeError(restore.error)
              : null
          }
          onConfirm={() => restore.mutate(restoring)}
          onCancel={() => setRestoring(null)}
        >
          This request goes back to how it was. Other requests are not touched, and the current
          version stays in the history.
        </ConfirmModal>
      )}
    </>
  );
}
