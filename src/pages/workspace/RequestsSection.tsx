import { useQuery } from '@tanstack/react-query';
import { Lock, PencilRuler, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import type { ApiRequest } from '@/entities/api-document/model/types';
import type { Project } from '@/entities/project/projectGateway';

import { documentQuery } from '@/entities/api-document/documentQuery';
import { statusLabels } from '@/entities/api-document/model/labels';
import { groupByTag } from '@/entities/api-document/model/readDocument';
import { useGateways } from '@/entities/gateways/gateways';
import { AuthorshipLine } from '@/features/activity/AuthorshipLine';
import { HistoryTab } from '@/features/activity/HistoryTab';
import { useLocks } from '@/features/collaboration/locks';
import { notesQuery } from '@/features/notes/notesQuery';
import { NotesTab } from '@/features/notes/NotesTab';
import { DeleteRequestDialog } from '@/features/request-editor/ui/DeleteRequestDialog';
import { EditorDialog } from '@/features/request-editor/ui/EditorDialog';
import { StatusControl } from '@/features/request-editor/ui/StatusControl';
import { ServerPill } from '@/pages/workspace/ServerPill';
import { useSplit } from '@/pages/workspace/useSplit';
import { readPreference, writePreference } from '@/shared/lib/preferences';
import { ErrorText } from '@/shared/ui/porcelain/ErrorText';
import { Modal } from '@/shared/ui/porcelain/Modal';
import { Segmented } from '@/shared/ui/porcelain/Segmented';
import { RequestList } from '@/widgets/request-explorer/RequestList';
import { RequestMap } from '@/widgets/request-explorer/RequestMap';
import { RequestPanel } from '@/widgets/request-panel/RequestPanel';

const layoutKey = 'schematica-request-layout';
type Layout = 'map' | 'list';

function matches(request: ApiRequest, search: string) {
  const text = `${request.method} ${request.path} ${request.summary} ${request.tags.join(' ')}`;
  return text.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase());
}

interface RequestsSectionProps {
  projectId: string;
  project: Project | undefined;
  canEdit: boolean;
  canModerate: boolean;
  /** Whether the dock asked for a new request. */
  adding: boolean;
  onAdd: () => void;
  onAddingDone: () => void;
  onImport: () => void;
}

/** The map or list of requests, with the open request beside it. */
export function RequestsSection(props: RequestsSectionProps) {
  const { projectId, project, canEdit } = props;
  const { collaboration, documents } = useGateways();
  const [params, setParams] = useSearchParams();
  const [layout, setLayout] = useState<Layout>(() =>
    readPreference(layoutKey) === 'list' ? 'list' : 'map',
  );
  const [search, setSearch] = useState('');
  const [serverChoice, setServerChoice] = useState<string | null>(null);
  const { split, divider } = useSplit();
  const [dialog, setDialog] = useState<'edit' | 'delete' | 'locked' | null>(null);
  const locks = useLocks(projectId);
  const document = useQuery(documentQuery(documents, projectId));

  const requests = document.data?.model.requests ?? [];
  const selected = requests.find((request) => request.key === params.get('request')) ?? null;
  const selectedLock = selected === null ? undefined : locks.get(selected.key);
  const noteCount = useQuery({
    ...notesQuery(collaboration, projectId, selected ?? { method: '', path: '' }),
    enabled: selected !== null,
  }).data?.length;
  const groups = groupByTag(requests.filter((request) => matches(request, search)));
  const servers = document.data?.model.servers ?? [];
  const server =
    servers.find((entry) => entry.url === serverChoice)?.url ??
    servers[0]?.url ??
    window.location.origin;
  const inset = selected === null ? 0 : 100 - split;
  const editorOpen = canEdit && (props.adding || (dialog === 'edit' && selected !== null));

  const select = (key: string | null) =>
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (key === null) next.delete('request');
        else next.set('request', key);
        return next;
      },
      { replace: selected !== null },
    );

  const changeLayout = (next: Layout) => {
    setLayout(next);
    writePreference(layoutKey, next);
  };

  useEffect(() => {
    const close = (event: KeyboardEvent) => {
      // A dialog handles Escape itself and marks the event.
      if (event.key !== 'Escape' || event.defaultPrevented || dialog !== null) return;
      setParams((current) => {
        const next = new URLSearchParams(current);
        next.delete('request');
        return next;
      });
    };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [setParams, dialog]);

  return (
    <>
      <div className="floating views">
        <Segmented
          label="Layout"
          value={layout}
          options={[
            { value: 'map', label: 'Map' },
            { value: 'list', label: 'List' },
          ]}
          onChange={changeLayout}
        />
      </div>
      <ServerPill
        servers={servers}
        links={project?.links ?? []}
        server={server}
        onChoose={setServerChoice}
      />
      <label className="floating finder">
        <Search className="size-4 text-[var(--dim)]" />
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Find a request…"
          aria-label="Find a request"
          dir="auto"
        />
      </label>

      {document.error === null ? null : (
        <div className="mx-auto max-w-lg pt-40">
          <ErrorText errors={[document.error]} />
        </div>
      )}
      {document.isPending ? <p className="empty pt-44">Loading requests…</p> : null}
      {document.isSuccess && requests.length === 0 ? (
        <div className="empty pt-44">
          <p>This project has no requests yet.</p>
          {canEdit ? (
            <p>
              <button type="button" className="link-button" onClick={props.onAdd}>
                Add the first one
              </button>{' '}
              or{' '}
              <button type="button" className="link-button" onClick={props.onImport}>
                import a file
              </button>
              .
            </p>
          ) : null}
        </div>
      ) : null}

      {requests.length === 0 ? null : layout === 'map' ? (
        <RequestMap
          title={project?.name ?? document.data?.model.title ?? ''}
          groups={groups}
          selected={selected?.key ?? null}
          inset={inset}
          onSelect={select}
        />
      ) : (
        <RequestList
          groups={groups}
          selected={selected?.key ?? null}
          inset={inset}
          searching={search.trim() !== ''}
          onSelect={select}
          locks={locks}
        />
      )}

      {selected === null ? null : (
        <>
          <div
            className="divider"
            style={{ left: `${split}vw` }}
            role="separator"
            aria-orientation="vertical"
            title="Drag to resize · double-click to reset"
            {...divider}
          />
          <RequestPanel
            key={selected.key}
            request={selected}
            server={server}
            width={100 - split}
            onClose={() => select(null)}
            state={
              <>
                {canEdit && document.data ? (
                  <StatusControl
                    projectId={projectId}
                    document={document.data}
                    request={selected}
                  />
                ) : (
                  <span className={`status-mark status-${selected.status}`}>
                    {statusLabels[selected.status]}
                  </span>
                )}
                {selectedLock === undefined ? null : (
                  <span className="locked">
                    <Lock />
                    Locked by <bdi>{selectedLock}</bdi>
                  </span>
                )}
                <AuthorshipLine projectId={projectId} target={selected} />
              </>
            }
            noteCount={noteCount ?? null}
            notes={
              <NotesTab
                key={selected.key}
                projectId={projectId}
                target={selected}
                canModerate={props.canModerate}
              />
            }
            history={
              document.data ? (
                <HistoryTab
                  projectId={projectId}
                  document={document.data}
                  request={selected}
                  canEdit={canEdit}
                />
              ) : null
            }
            actions={
              canEdit ? (
                <button
                  type="button"
                  className="button button-main"
                  onClick={() => setDialog(selectedLock === undefined ? 'edit' : 'locked')}
                >
                  <PencilRuler className="size-4" />
                  Edit
                </button>
              ) : (
                <span className="tag">Read only</span>
              )
            }
            endActions={
              canEdit ? (
                <button
                  type="button"
                  className="button button-danger push-end"
                  onClick={() => setDialog('delete')}
                >
                  Delete
                </button>
              ) : null
            }
          />
        </>
      )}

      {dialog === 'locked' ? (
        <Modal title="Endpoint is locked" onClose={() => setDialog(null)}>
          <div className="modal-body">
            <p>
              <bdi>{selectedLock ?? 'Someone'}</bdi> is editing this request. You can edit it when
              they finish.
            </p>
          </div>
          <footer className="modal-foot justify-end">
            <button type="button" className="button" onClick={() => setDialog(null)}>
              OK
            </button>
          </footer>
        </Modal>
      ) : null}
      {editorOpen ? (
        <EditorDialog
          projectId={projectId}
          projectName={project?.name ?? 'API'}
          document={document.data ?? null}
          request={props.adding ? null : selected}
          onSaved={(key) => {
            setDialog(null);
            props.onAddingDone();
            setSearch('');
            select(key);
          }}
          onClose={() => {
            setDialog(null);
            props.onAddingDone();
          }}
        />
      ) : null}
      {dialog === 'delete' && selected !== null && document.data ? (
        <DeleteRequestDialog
          projectId={projectId}
          document={document.data}
          request={selected}
          onDeleted={() => {
            setDialog(null);
            select(null);
          }}
          onCancel={() => setDialog(null)}
        />
      ) : null}
    </>
  );
}
