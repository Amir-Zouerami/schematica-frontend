import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { z } from 'zod';

import type { ApiRequest } from '@/entities/api-document/model/types';

import { documentQuery, type ProjectDocument } from '@/entities/api-document/api/documentApi';
import { rawOperationOf } from '@/entities/api-document/draft/readDraft';
import {
  type Activity,
  activityQuery,
  concernsRequest,
  revisionOf,
} from '@/features/activity/activityApi';
import { ChangelogList } from '@/features/activity/ChangelogList';
import { updateOperation } from '@/features/request-editor/api/requestApi';
import { requestValidated } from '@/shared/api/apiClient';
import { describeError, isStaleWrite } from '@/shared/api/errors';
import { isJsonValue, type JsonObject } from '@/shared/types/json';
import { ConfirmModal } from '@/shared/ui/porcelain/Modal';
import { toast } from '@/shared/ui/porcelain/toast';

const revisionSchema = z.object({
  document: z.custom<JsonObject>(
    (value) => typeof value === 'object' && value !== null && isJsonValue(value),
  ),
});

interface HistoryTabProps {
  projectId: string;
  document: ProjectDocument;
  request: ApiRequest;
  canEdit: boolean;
}

/** What happened to this request, with the option to bring an earlier version of it back. */
export function HistoryTab({ projectId, document, request, canEdit }: HistoryTabProps) {
  const client = useQueryClient();
  const [restoring, setRestoring] = useState<number | null>(null);
  const activity = useInfiniteQuery(activityQuery(projectId));
  const events = (activity.data?.pages.flatMap((page) => page.items) ?? []).filter((event) =>
    concernsRequest(event, request.method, request.path),
  );

  const restore = useMutation({
    // Only this request is brought back; the rest of the document stays as it is now.
    mutationFn: async (revision: number) => {
      const { data } = await requestValidated(
        `/projects/${projectId}/api-document/revisions/${revision}`,
        revisionSchema,
      );
      const operation = rawOperationOf(data.document, request.method, request.path);
      if (Object.keys(operation).length === 0) {
        throw new Error('That revision does not contain this request at its current path.');
      }
      await updateOperation(projectId, document.etag, request, request, operation);
    },
    onSuccess: async (_, revision) => {
      setRestoring(null);
      await client.invalidateQueries({ queryKey: documentQuery(projectId).queryKey });
      await client.invalidateQueries({ queryKey: activityQuery(projectId).queryKey });
      toast(`Restored revision ${revision}`);
    },
    onError: () => client.invalidateQueries({ queryKey: documentQuery(projectId).queryKey }),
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
