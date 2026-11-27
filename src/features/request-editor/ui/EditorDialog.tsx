import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import type { ProjectDocument } from '@/entities/api-document/documentQuery';
import type { RequestDraft } from '@/entities/api-document/draft/types';
import type { ApiRequest } from '@/entities/api-document/model/types';

import { draftFromCurl } from '@/entities/api-document/draft/fromCurl';
import { findProblem } from '@/entities/api-document/draft/problems';
import { emptyDraft, readDraft } from '@/entities/api-document/draft/readDraft';
import { same } from '@/entities/api-document/draft/writeOperation';
import { requestKey } from '@/entities/api-document/model/readDocument';
import { useGateways } from '@/entities/gateways/gateways';
import { useEditLock } from '@/features/collaboration/locks';
import {
  operationSnapshot,
  type Original,
  saveRequest,
  StaleRequest,
} from '@/features/request-editor/model/saveRequest';
import { ConflictDialog } from '@/features/request-editor/ui/ConflictDialog';
import { CurlPane } from '@/features/request-editor/ui/CurlPane';
import { RequestForm } from '@/features/request-editor/ui/RequestForm';
import { ResponsesForm } from '@/features/request-editor/ui/ResponsesForm';
import { describeError } from '@/shared/api/errors';
import { ConfirmModal, Modal } from '@/shared/ui/porcelain/Modal';
import { PathText } from '@/shared/ui/porcelain/PathText';
import { Segmented } from '@/shared/ui/porcelain/Segmented';
import { toast } from '@/shared/ui/porcelain/toast';
import { Verb } from '@/shared/ui/porcelain/Verb';

type Tab = 'request' | 'responses';

interface EditorDialogProps {
  projectId: string;
  projectName: string;
  document: ProjectDocument | null;
  /** Null adds a new request. */
  request: ApiRequest | null;
  initialTab?: Tab;
  onSaved: (key: string) => void;
  onClose: () => void;
}

function startingPoint(document: ProjectDocument | null, request: ApiRequest | null) {
  if (document === null || request === null) return { draft: emptyDraft(), original: null };
  const draft = readDraft(document.document, request);
  const at = { method: request.method, path: request.path };
  const original: Original = { ...at, draft, operation: operationSnapshot(document, at) };
  return { draft, original };
}

export function EditorDialog(props: EditorDialogProps) {
  const client = useQueryClient();
  const { documents, transfer } = useGateways();
  // Read once: a refetch in the background must not replace what is being typed.
  const [start, setStart] = useState(() => startingPoint(props.document, props.request));
  const [draft, setDraft] = useState<RequestDraft>(start.draft);
  const [curl, setCurl] = useState('');
  const [mode, setMode] = useState<'curl' | 'form'>(props.request === null ? 'curl' : 'form');
  const [tab, setTab] = useState<Tab>(props.initialTab ?? 'request');
  const [selected, setSelected] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [leaving, setLeaving] = useState(false);
  const [conflict, setConflict] = useState<ProjectDocument | null>(null);
  const { original } = start;
  const requests = props.document?.model.requests ?? [];
  const raw = props.document?.document ?? {};
  const lockWarning = useEditLock(props.projectId, original);

  const save = useMutation({
    mutationFn: (input: { draft: RequestDraft; original: Original | null }) =>
      saveRequest({
        client,
        documents,
        transfer,
        projectId: props.projectId,
        projectName: props.projectName,
        ...input,
      }),
    onSuccess: (key) => {
      toast(original === null ? 'Request added' : 'Saved');
      props.onSaved(key);
    },
    onError: (failure) => {
      if (failure instanceof StaleRequest) setConflict(failure.current);
      else setError(describeError(failure));
    },
  });

  const change = (next: RequestDraft) => {
    setDraft(next);
    setError('');
  };

  const taken = new Set(
    requests
      .map((request) => request.key)
      .filter((key) => original === null || key !== requestKey(original.method, original.path)),
  );

  const submit = (candidate: RequestDraft, base: Original | null) => {
    const problem = findProblem(candidate, taken);
    if (problem !== null) {
      setError(problem.message);
      setTab(problem.tab);
      setMode('form');
      if (problem.responseId !== undefined) setSelected(problem.responseId);
      return;
    }
    save.mutate({ draft: candidate, original: base });
  };

  /** The form's draft, reading the pasted command first when that is what is on screen. */
  const fromScreen = (): RequestDraft | null => {
    if (mode !== 'curl') return draft;
    try {
      const parsed = draftFromCurl(curl);
      setDraft(parsed);
      return parsed;
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'The command could not be read.');
      return null;
    }
  };

  const dirty =
    original === null && mode === 'curl' ? curl.trim() !== '' : !same(draft, start.draft);
  const close = () => (dirty ? setLeaving(true) : props.onClose());

  const theirsRequest = conflict?.model.requests.find(
    (request) => original !== null && request.key === requestKey(original.method, original.path),
  );

  const takeTheirs = () => {
    if (conflict === null || theirsRequest === undefined) {
      props.onClose();
      return;
    }
    const next = startingPoint(conflict, theirsRequest);
    setStart(next);
    setDraft(next.draft);
    setConflict(null);
    toast('Loaded the latest version');
  };

  const keepMine = () => {
    if (conflict === null) return;
    setConflict(null);
    // Saving again against what is there now: a deliberate overwrite of their version.
    const base =
      original === null || theirsRequest === undefined
        ? null
        : { ...original, operation: operationSnapshot(conflict, original) };
    submit(draft, base);
  };

  return (
    <>
      <Modal
        size="huge"
        title={original === null ? 'New request' : 'Edit request'}
        onClose={close}
        heading={
          original === null ? (
            <Segmented
              label="How to add"
              value={mode}
              options={[
                { value: 'curl', label: 'Paste cURL' },
                { value: 'form', label: 'Fill a form' },
              ]}
              onChange={(next) => {
                setMode(next);
                setError('');
              }}
            />
          ) : (
            <span className="flex items-center gap-3 font-normal">
              <Verb method={draft.method} />
              <code dir="ltr">
                <PathText path={draft.path} />
              </code>
            </span>
          )
        }
      >
        {mode === 'form' ? (
          <div className="modal-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'request'}
              onClick={() => setTab('request')}
            >
              Request
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'responses'}
              onClick={() => setTab('responses')}
            >
              Responses
            </button>
          </div>
        ) : null}
        <div className="modal-body modal-body-sunk">
          {lockWarning === null ? null : <p className="locked mb-3">{lockWarning}</p>}
          {mode === 'curl' ? (
            <CurlPane
              command={curl}
              onChange={(next) => {
                setCurl(next);
                setError('');
              }}
            />
          ) : tab === 'request' ? (
            <RequestForm
              draft={draft}
              before={original?.draft ?? null}
              document={raw}
              knownTags={[...new Set(requests.flatMap((request) => request.tags))]}
              onChange={change}
            />
          ) : (
            <ResponsesForm
              draft={draft}
              before={original?.draft ?? null}
              document={raw}
              selected={selected}
              onSelect={setSelected}
              onChange={change}
            />
          )}
        </div>
        <footer className="modal-foot">
          <span className="error-text mr-auto" role="alert">
            {error}
          </span>
          <button type="button" className="button" onClick={close}>
            Cancel
          </button>
          {mode === 'curl' ? (
            <button
              type="button"
              className="button"
              onClick={() => {
                if (fromScreen() !== null) setMode('form');
              }}
            >
              Adjust in the form
            </button>
          ) : null}
          <button
            type="button"
            className="button button-main"
            disabled={save.isPending}
            onClick={() => {
              const candidate = fromScreen();
              if (candidate !== null) submit(candidate, original);
            }}
          >
            {original === null ? 'Add request' : 'Save changes'}
          </button>
        </footer>
      </Modal>
      {conflict === null ? null : (
        <ConflictDialog
          projectId={props.projectId}
          mine={draft}
          theirs={theirsRequest === undefined ? null : readDraft(conflict.document, theirsRequest)}
          onReview={() => setConflict(null)}
          onTakeTheirs={takeTheirs}
          onKeepMine={keepMine}
        />
      )}
      {leaving ? (
        <ConfirmModal
          title="Discard unsaved changes?"
          confirmLabel="Discard changes"
          onConfirm={props.onClose}
          onCancel={() => setLeaving(false)}
        >
          You have unsaved changes in this form. Closing it will lose them.
        </ConfirmModal>
      ) : null}
    </>
  );
}
