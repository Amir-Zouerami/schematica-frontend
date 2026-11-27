import { useMutation, useQueryClient } from '@tanstack/react-query';

import type { ApiRequest } from '@/entities/api-document/model/types';

import { documentQuery, type ProjectDocument } from '@/entities/api-document/api/documentApi';
import { deleteOperation } from '@/features/request-editor/api/requestApi';
import { describeError, isStaleWrite } from '@/shared/api/errors';
import { ConfirmModal } from '@/shared/ui/porcelain/Modal';
import { PathText } from '@/shared/ui/porcelain/PathText';
import { toast } from '@/shared/ui/porcelain/toast';

interface DeleteRequestDialogProps {
  projectId: string;
  document: ProjectDocument;
  request: ApiRequest;
  onDeleted: () => void;
  onCancel: () => void;
}

export function DeleteRequestDialog(props: DeleteRequestDialogProps) {
  const client = useQueryClient();
  const { request, projectId } = props;
  const key = documentQuery(projectId).queryKey;

  const remove = useMutation({
    mutationFn: () => deleteOperation(projectId, props.document.etag, request),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: key });
      toast('Request deleted');
      props.onDeleted();
    },
    // Shows what is there now, so the next attempt is an informed one.
    onError: () => client.invalidateQueries({ queryKey: key }),
  });

  return (
    <ConfirmModal
      title="Delete this request?"
      confirmLabel="Delete request"
      pending={remove.isPending}
      error={
        remove.isError
          ? isStaleWrite(remove.error)
            ? 'The document changed while you were deciding. Check the request and try again.'
            : describeError(remove.error)
          : null
      }
      onConfirm={() => remove.mutate()}
      onCancel={props.onCancel}
    >
      <p>
        <b>{request.method.toUpperCase()}</b>{' '}
        <code dir="ltr">
          <PathText path={request.path} />
        </code>{' '}
        will be removed from the document. Earlier revisions keep it.
      </p>
    </ConfirmModal>
  );
}
