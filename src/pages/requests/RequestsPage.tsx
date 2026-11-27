import { useQuery } from '@tanstack/react-query';
import {
  BookOpen,
  Download,
  LayoutGrid,
  PencilRuler,
  Search,
  Settings,
  Upload,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';

import { projectRoute } from '@/app/router/routeConfig';
import { documentQuery } from '@/entities/api-document/api/documentApi';
import { groupByTag } from '@/entities/api-document/model/readDocument';
import type { ApiRequest } from '@/entities/api-document/model/types';
import { usePermissions } from '@/entities/project/usePermissions';
import { getProject, projectKeys } from '@/features/projects/api/projectApi';
import { useSplit } from '@/pages/requests/useSplit';
import { describeError } from '@/shared/api/errors';
import { Alert } from '@/shared/ui/alert';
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
  const { canEdit, canManage } = usePermissions(projectId);

  const project = useQuery({
    queryKey: projectKeys.detail(projectId),
    queryFn: ({ signal }) => getProject(projectId, signal),
  });
  const document = useQuery(documentQuery(projectId));

  const requests = document.data?.model.requests ?? [];
  const selected = requests.find((request) => request.key === params.get('request')) ?? null;
  const groups = groupByTag(requests.filter((request) => matches(request, search)));
  const servers = document.data?.model.servers ?? [];
  const server =
    servers.find((entry) => entry.url === serverChoice)?.url ??
    servers[0]?.url ??
    window.location.origin;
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
      if (event.key === 'Escape' && !event.defaultPrevented) setParams({});
    };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [setParams]);

  const error = project.error ?? document.error;

  return (
    <>
      <Brand project={project.data?.name} />
      <AccountBar />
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
            <Link className="link-button" to={projectRoute(projectId, 'imports')}>
              Import an OpenAPI file or a cURL command
            </Link>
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
          />
        </>
      )}

      <nav className="floating dock" aria-label="Project">
        <Link to="/">Universe</Link>
        <button type="button" aria-current={selected === null} onClick={() => select(null)}>
          <LayoutGrid className="size-4" />
          Requests
        </button>
        <Link to={projectRoute(projectId, 'docs')}>
          <BookOpen className="size-4" />
          Docs
        </Link>
        {canEdit ? (
          <>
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
