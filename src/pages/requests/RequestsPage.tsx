import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import {
  BookOpen,
  Download,
  LayoutGrid,
  Lock,
  PencilRuler,
  Plus,
  Search,
  Settings,
  Upload,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';

import type { ApiRequest } from '@/entities/api-document/model/types';

import { projectRoute } from '@/app/router/routeConfig';
import { documentQuery } from '@/entities/api-document/api/documentApi';
import { statusLabels } from '@/entities/api-document/model/labels';
import { groupByTag } from '@/entities/api-document/model/readDocument';
import { usePermissions } from '@/entities/project/usePermissions';
import { activityQuery } from '@/features/activity/activityApi';
import { ChangelogList } from '@/features/activity/ChangelogList';
import { HistoryTab } from '@/features/activity/HistoryTab';
import { useLocks } from '@/features/collaboration/locks';
import { notesQuery } from '@/features/notes/notesApi';
import { NotesTab } from '@/features/notes/NotesTab';
import { NotificationBell } from '@/features/notifications/NotificationBell';
import { getProject, projectKeys } from '@/features/projects/api/projectApi';
import { DeleteRequestDialog } from '@/features/request-editor/ui/DeleteRequestDialog';
import { EditorDialog } from '@/features/request-editor/ui/EditorDialog';
import { StatusControl } from '@/features/request-editor/ui/StatusControl';
import { useSplit } from '@/pages/requests/useSplit';
import { describeError } from '@/shared/api/errors';
import { Alert } from '@/shared/ui/alert';
import { Modal } from '@/shared/ui/porcelain/Modal';
import { Segmented } from '@/shared/ui/porcelain/Segmented';
import { copyText } from '@/shared/ui/porcelain/toast';
import { AccountBar } from '@/widgets/chrome/AccountBar';
import { Brand } from '@/widgets/chrome/Brand';
import { RequestList } from '@/widgets/request-explorer/RequestList';
import { RequestMap } from '@/widgets/request-explorer/RequestMap';
import { RequestPanel } from '@/widgets/request-panel/RequestPanel';

const layoutKey = 'schematica-request-layout';
type Layout = 'map' | 'list';

function storedLayout(): Layout {
  try {
    return window.localStorage.getItem(layoutKey) === 'list' ? 'list' : 'map';
  } catch {
    return 'map';
  }
}

function matches(request: ApiRequest, search: string) {
  const text = `${request.method} ${request.path} ${request.summary} ${request.tags.join(' ')}`;
  return text.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase());
}

/** A project's requests: the map or list on the left, the open request on the right. */
function RequestsPage() {
  const { projectId = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const [layout, setLayout] = useState<Layout>(storedLayout);
  const [search, setSearch] = useState('');
  const [serverChoice, setServerChoice] = useState<string | null>(null);
  const { split, divider } = useSplit();
  const [dialog, setDialog] = useState<'new' | 'edit' | 'delete' | 'locked' | null>(null);
  const [section, setSection] = useState<'requests' | 'changelog'>('requests');
  const locks = useLocks(projectId);
  const [editTab, setEditTab] = useState<'request' | 'responses'>('request');
  const { canEdit, canManage } = usePermissions(projectId);

  const project = useQuery({
    queryKey: projectKeys.detail(projectId),
    queryFn: ({ signal }) => getProject(projectId, signal),
  });
  const document = useQuery(documentQuery(projectId));

  const requests = document.data?.model.requests ?? [];
  const selected = requests.find((request) => request.key === params.get('request')) ?? null;
  const selectedLock = selected === null ? undefined : locks.get(selected.key);
  const noteCount = useQuery({
    ...notesQuery(projectId, selected ?? { method: '', path: '' }),
    enabled: selected !== null,
  }).data?.length;
  const changelog = useInfiniteQuery({
    ...activityQuery(projectId),
    enabled: section === 'changelog',
  });
  const groups = groupByTag(requests.filter((request) => matches(request, search)));
  const servers = document.data?.model.servers ?? [];
  const server =
    servers.find((entry) => entry.url === serverChoice)?.url ??
    servers[0]?.url ??
    window.location.origin;
  const showRequests = section === 'requests';
  const inset = selected === null ? 0 : 100 - split;

  const select = (key: string | null) =>
    setParams(key === null ? {} : { request: key }, { replace: selected !== null });

  const changeLayout = (next: Layout) => {
    setLayout(next);
    try {
      window.localStorage.setItem(layoutKey, next);
    } catch {
      // Remembering the choice is a convenience only.
    }
  };

  useEffect(() => {
    const close = (event: KeyboardEvent) => {
      // A dialog handles Escape itself and marks the event.
      if (event.key === 'Escape' && !event.defaultPrevented && dialog === null) setParams({});
    };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [setParams, dialog]);

  const error = project.error ?? document.error;

  return (
    <>
      <Brand project={project.data?.name} />
      <AccountBar>
        <NotificationBell
          projectId={projectId}
          onOpen={(method, path) => {
            setSection('requests');
            select(`${method} ${path}`);
          }}
        />
      </AccountBar>
      <nav className="floating sections" aria-label="Sections">
        {(['requests', 'changelog'] as const).map((key) => (
          <button
            key={key}
            type="button"
            aria-current={section === key ? 'page' : undefined}
            onClick={() => setSection(key)}
          >
            {key === 'requests' ? 'Requests' : 'Changelog'}
          </button>
        ))}
      </nav>
      {showRequests ? (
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
          {servers.length > 0 ? (
            <div className="floating server">
              <span className="text-[var(--dim)]">Server</span>
              <select
                className="select-plain"
                aria-label="Active server"
                dir="ltr"
                value={server}
                onChange={(event) => setServerChoice(event.target.value)}
              >
                {servers.map((entry) => (
                  <option key={entry.url} value={entry.url}>
                    {entry.url}
                  </option>
                ))}
              </select>
              <button type="button" className="link-button" onClick={() => void copyText(server)}>
                Copy
              </button>
            </div>
          ) : null}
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

          {error !== null ? (
            <div className="mx-auto max-w-lg pt-40">
              <Alert tone="danger">{describeError(error)}</Alert>
            </div>
          ) : null}
          {document.isPending ? <p className="empty pt-44">Loading requests…</p> : null}
          {document.isSuccess && requests.length === 0 ? (
            <div className="empty pt-44">
              <p>This project has no requests yet.</p>
              {canEdit ? (
                <p>
                  <button type="button" className="link-button" onClick={() => setDialog('new')}>
                    Add the first one
                  </button>{' '}
                  or{' '}
                  <Link className="link-button" to={projectRoute(projectId, 'imports')}>
                    import a file
                  </Link>
                  .
                </p>
              ) : null}
            </div>
          ) : null}

          {requests.length === 0 ? null : layout === 'map' ? (
            <RequestMap
              title={project.data?.name ?? document.data?.model.title ?? ''}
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
                  </>
                }
                noteCount={noteCount ?? null}
                notes={
                  <NotesTab
                    key={selected.key}
                    projectId={projectId}
                    target={selected}
                    canModerate={canEdit}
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
                    <>
                      <button
                        type="button"
                        className="button button-main"
                        onClick={() => {
                          setEditTab('request');
                          setDialog(selectedLock === undefined ? 'edit' : 'locked');
                        }}
                      >
                        <PencilRuler className="size-4" />
                        Edit
                      </button>
                    </>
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
        </>
      ) : (
        <main className="section-page">
          <section className="card-porcelain">
            <h1 className="text-lg font-bold text-[var(--strong)]">Changelog</h1>
            {changelog.isPending ? (
              <p className="empty">Loading…</p>
            ) : (
              <ChangelogList
                events={changelog.data?.pages.flatMap((page) => page.items) ?? []}
                empty="No changelog entries found for this project."
              />
            )}
            {changelog.hasNextPage ? (
              <button
                type="button"
                className="link-button"
                onClick={() => void changelog.fetchNextPage()}
              >
                Load older entries
              </button>
            ) : null}
          </section>
        </main>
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

      {canEdit && (dialog === 'new' || (dialog === 'edit' && selected !== null)) ? (
        <EditorDialog
          projectId={projectId}
          projectName={project.data?.name ?? 'API'}
          document={document.data ?? null}
          request={dialog === 'edit' ? selected : null}
          initialTab={dialog === 'edit' ? editTab : 'request'}
          onSaved={(key) => {
            setDialog(null);
            setSearch('');
            setParams({ request: key });
          }}
          onClose={() => setDialog(null)}
        />
      ) : null}
      {dialog === 'delete' && selected !== null && document.data ? (
        <DeleteRequestDialog
          projectId={projectId}
          document={document.data}
          request={selected}
          onDeleted={() => {
            setDialog(null);
            setParams({});
          }}
          onCancel={() => setDialog(null)}
        />
      ) : null}

      <nav className="floating dock" aria-label="Project">
        <Link to="/">Universe</Link>
        <button
          type="button"
          aria-current={selected === null && showRequests}
          onClick={() => {
            setSection('requests');
            select(null);
          }}
        >
          <LayoutGrid className="size-4" />
          Requests
        </button>
        <Link to={projectRoute(projectId, 'docs')}>
          <BookOpen className="size-4" />
          Docs
        </Link>
        {canEdit ? (
          <>
            <button type="button" className="dock-main" onClick={() => setDialog('new')}>
              <Plus className="size-4" />
              New request
            </button>
            <Link to={projectRoute(projectId, 'editor')}>
              <PencilRuler className="size-4" />
              Editor
            </Link>
            <Link to={projectRoute(projectId, 'imports')}>
              <Upload className="size-4" />
              Import
            </Link>
          </>
        ) : null}
        <Link to={projectRoute(projectId, 'exports')}>
          <Download className="size-4" />
          Export
        </Link>
        {canManage ? (
          <Link to={projectRoute(projectId, 'settings')}>
            <Settings className="size-4" />
            Settings
          </Link>
        ) : null}
      </nav>
    </>
  );
}

export default RequestsPage;
