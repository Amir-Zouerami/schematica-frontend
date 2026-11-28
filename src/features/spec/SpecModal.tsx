import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Maximize2, Minimize2 } from 'lucide-react';
import { useState } from 'react';

import { documentQuery, type ProjectDocument } from '@/entities/api-document/documentQuery';
import { LastUpdate } from '@/entities/document/LastUpdate';
import { startDocument } from '@/entities/document/startDocument';
import { useGateways } from '@/entities/gateways/gateways';
import { SpecSidebar } from '@/features/spec/SpecSidebar';
import { emptySpec, specProblem, specText } from '@/features/spec/specText';
import { isStaleWrite } from '@/shared/api/errors';
import { queryKeys } from '@/shared/api/queryKeys';
import { CodeEditor } from '@/shared/ui/code-editor/CodeEditor';
import { DiffViewer } from '@/shared/ui/code-editor/DiffViewer';
import { ErrorText } from '@/shared/ui/porcelain/ErrorText';
import { ConfirmModal, Modal } from '@/shared/ui/porcelain/Modal';
import { toast } from '@/shared/ui/porcelain/toast';

interface SpecModalProps {
  projectId: string;
  projectName: string;
  canEdit: boolean;
  onClose: () => void;
}

/** The whole OpenAPI document as text. */
export function SpecModal(props: SpecModalProps) {
  const { documents } = useGateways();
  const document = useQuery({ ...documentQuery(documents, props.projectId), staleTime: 0 });
  if (document.data === undefined || !document.isFetchedAfterMount) {
    return (
      <Modal title="Edit OpenAPI" onClose={props.onClose}>
        <div className="modal-body">
          <p className="empty">Loading the document…</p>
          <ErrorText errors={[document.error]} />
        </div>
      </Modal>
    );
  }
  return <SpecEditor {...props} loaded={document.data} />;
}

interface Base {
  /** Null while the project has no document. */
  document: ProjectDocument | null;
  text: string;
}

function SpecEditor(props: SpecModalProps & { loaded: ProjectDocument | null }) {
  const { projectId, projectName, canEdit } = props;
  const { documents, transfer } = useGateways();
  const client = useQueryClient();
  const query = documentQuery(documents, projectId);
  const baseOf = (document: ProjectDocument | null): Base => ({
    document,
    text: specText(document?.document ?? emptySpec(projectName)),
  });
  // Read once: a refetch in the background must not replace what is being typed.
  const [base, setBase] = useState(() => baseOf(props.loaded));
  const [text, setText] = useState(base.text);
  const [full, setFull] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [clash, setClash] = useState<ProjectDocument | null>(null);
  const [comparing, setComparing] = useState<{ revision: number; text: string } | null>(null);
  const [restoring, setRestoring] = useState<number | null>(null);
  const dirty = text !== base.text;
  const problem = specProblem(text);

  const reload = async () => {
    await client.invalidateQueries({ queryKey: query.queryKey });
    await client.invalidateQueries({ queryKey: queryKeys.revisions(projectId) });
    return client.fetchQuery({ ...query, staleTime: 0 });
  };
  const adopt = (document: ProjectDocument | null) => {
    const next = baseOf(document);
    setBase(next);
    setText(next.text);
  };

  const save = useMutation({
    mutationFn: async (against: ProjectDocument | null) => {
      let target = against;
      if (target === null) {
        await startDocument(transfer, projectId, projectName);
        target = await client.fetchQuery({ ...query, staleTime: 0 });
        if (target === null) throw new Error('The document could not be created.');
      }
      await documents.replace(projectId, target.etag, text);
    },
    onSuccess: async () => {
      setClash(null);
      adopt(await reload());
      toast('Document saved');
    },
    onError: async (error) => {
      if (isStaleWrite(error)) setClash(await reload());
    },
  });
  const restore = useMutation({
    mutationFn: (revision: number) =>
      documents.restore(projectId, base.document?.etag ?? '', revision),
    onSuccess: async () => {
      setRestoring(null);
      adopt(await reload());
      toast('Restored as a new revision');
    },
    onError: async () => adopt(await reload()),
  });
  const compare = useMutation({
    mutationFn: async (revision: number) => ({
      revision,
      text: specText(await documents.revision(projectId, revision)),
    }),
    onSuccess: setComparing,
  });

  return (
    <>
      <Modal
        size={full ? 'screen' : 'huge'}
        title={canEdit ? 'Edit OpenAPI' : 'OpenAPI document'}
        onClose={() => (dirty ? setLeaving(true) : props.onClose())}
        heading={
          <button
            type="button"
            className="icon-button ms-auto"
            aria-label={full ? 'Leave full screen' : 'Full screen'}
            onClick={() => setFull(!full)}
          >
            {full ? <Minimize2 /> : <Maximize2 />}
          </button>
        }
      >
        <div className="spec">
          <CodeEditor
            label="OpenAPI document"
            value={text}
            readOnly={!canEdit || save.isPending || restore.isPending}
            onChange={setText}
          />
          {base.document === null ? (
            <aside className="spec-side">
              <p className="hint-text">Nothing is saved yet.</p>
            </aside>
          ) : (
            <SpecSidebar
              projectId={projectId}
              revision={base.document.revision}
              canRestore={canEdit && !dirty}
              onView={(revision) => compare.mutate(revision)}
              onRestore={(revision) => {
                restore.reset();
                setRestoring(revision);
              }}
            />
          )}
        </div>
        <footer className="modal-foot">
          <span className="error-text me-auto" role="alert">
            {problem}
          </span>
          {isStaleWrite(save.error) ? null : <ErrorText errors={[save.error, compare.error]} />}
          {canEdit ? (
            <>
              <button
                type="button"
                className="button"
                disabled={!dirty}
                onClick={() => setText(base.text)}
              >
                Discard changes
              </button>
              <button
                type="button"
                className="button button-main"
                disabled={!dirty || problem !== null || save.isPending}
                onClick={() => save.mutate(base.document)}
              >
                {save.isPending ? 'Saving…' : 'Save document'}
              </button>
            </>
          ) : null}
        </footer>
      </Modal>

      {clash === null ? null : (
        <Modal size="huge" title="Someone else saved the document" onClose={() => setClash(null)}>
          <div className="modal-body flex min-h-0 flex-col">
            <p>Your edits are still in the editor and nothing was overwritten.</p>
            <LastUpdate projectId={projectId} />
            <p className="hint-text">Server version on the left, yours on the right.</p>
            <div className="spec-full">
              <DiffViewer original={specText(clash.document)} modified={text} />
            </div>
          </div>
          <footer className="modal-foot justify-end">
            <button type="button" className="button" onClick={() => setClash(null)}>
              Review my edits
            </button>
            <button
              type="button"
              className="button"
              onClick={() => {
                adopt(clash);
                setClash(null);
                save.reset();
              }}
            >
              Use server version (discard mine)
            </button>
            <button
              type="button"
              className="button button-danger"
              disabled={save.isPending}
              onClick={() => save.mutate(clash)}
            >
              Use my version (overwrite)
            </button>
          </footer>
        </Modal>
      )}
      {comparing === null ? null : (
        <Modal
          size="huge"
          title={`Revision ${comparing.revision} against the current document`}
          onClose={() => setComparing(null)}
        >
          <div className="modal-body">
            <div className="spec-full">
              <DiffViewer original={comparing.text} modified={base.text} />
            </div>
          </div>
        </Modal>
      )}
      {restoring === null ? null : (
        <ConfirmModal
          title={`Restore revision ${restoring}?`}
          confirmLabel="Restore"
          pending={restore.isPending}
          error={restore.error?.message ?? null}
          onConfirm={() => restore.mutate(restoring)}
          onCancel={() => setRestoring(null)}
        >
          The document goes back to how it was. The current version stays in the history.
        </ConfirmModal>
      )}
      {leaving ? (
        <ConfirmModal
          title="Discard unsaved changes?"
          confirmLabel="Discard changes"
          onConfirm={props.onClose}
          onCancel={() => setLeaving(false)}
        >
          You have unsaved changes to the document. Closing it will lose them.
        </ConfirmModal>
      ) : null}
    </>
  );
}

export default SpecModal;
