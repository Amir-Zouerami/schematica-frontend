import { useMutation, useQueryClient } from '@tanstack/react-query';

import { documentQuery, type ProjectDocument } from '@/entities/api-document/documentQuery';
import { readDraft } from '@/entities/api-document/draft/readDraft';
import { writeOperation } from '@/entities/api-document/draft/writeOperation';
import { statusLabels } from '@/entities/api-document/model/labels';
import { type ApiRequest, requestStatuses } from '@/entities/api-document/model/types';
import { useGateways } from '@/entities/gateways/gateways';
import { describeError, isStaleWrite } from '@/shared/api/errors';
import { toast } from '@/shared/ui/porcelain/toast';

/** Moves a request through Draft, In Review, Published and Deprecated from its header. */
export function StatusControl(props: {
  projectId: string;
  document: ProjectDocument;
  request: ApiRequest;
}) {
  const client = useQueryClient();
  const { documents } = useGateways();
  const { projectId, document, request } = props;
  const query = documentQuery(documents, projectId);

  const change = useMutation({
    mutationFn: async (status: ApiRequest['status']) => {
      const draft = readDraft(document.document, request);
      const original = { draft, method: request.method, path: request.path };
      const operation = writeOperation({
        document: document.document,
        draft: { ...draft, status },
        original,
      });
      await documents.updateOperation(projectId, document.etag, request, request, operation);
    },
    onSuccess: (_, status) => toast(`Status: ${statusLabels[status]}`),
    onError: (error) =>
      toast(
        isStaleWrite(error) ? 'The document changed meanwhile. Try again.' : describeError(error),
      ),
    onSettled: () => client.invalidateQueries({ queryKey: query.queryKey }),
  });

  return (
    <label className={`status-control status-${request.status}`}>
      <span className={`status-mark status-${request.status}`} />
      <select
        aria-label="Status"
        value={request.status}
        disabled={change.isPending}
        onChange={(event) => {
          const next = requestStatuses.find((status) => status === event.target.value);
          if (next !== undefined) change.mutate(next);
        }}
      >
        {requestStatuses.map((status) => (
          <option key={status} value={status}>
            {statusLabels[status]}
          </option>
        ))}
      </select>
    </label>
  );
}
