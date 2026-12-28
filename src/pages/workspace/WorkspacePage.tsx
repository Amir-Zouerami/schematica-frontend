import { useQuery } from '@tanstack/react-query';
import { Download, FileCode, LayoutGrid, Orbit, Plus, Settings, Upload, Users } from 'lucide-react';
import { lazy, Suspense, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';

import { usePermissions } from '@/entities/access/useProjectAccess';
import { documentQuery } from '@/entities/api-document/documentQuery';
import { useGateways } from '@/entities/gateways/gateways';
import { AccessDrawer } from '@/features/access/AccessDrawer';
import { ChangelogSection } from '@/features/activity/ChangelogSection';
import { EnvironmentsSection } from '@/features/environments/EnvironmentsSection';
import { InboxBell } from '@/features/notifications/InboxBell';
import { ProjectModal } from '@/features/projects/ProjectModal';
import { SchemasSection } from '@/features/schemas/SchemasSection';
import { ExportDrawer } from '@/features/transfer/ExportDrawer';
import { ImportDrawer } from '@/features/transfer/ImportDrawer';
import { RequestsSection } from '@/pages/workspace/RequestsSection';
import { queryKeys } from '@/shared/api/queryKeys';
import { ErrorText } from '@/shared/ui/porcelain/ErrorText';
import { Modal } from '@/shared/ui/porcelain/Modal';
import { AccountBar } from '@/widgets/chrome/AccountBar';
import { Brand } from '@/widgets/chrome/Brand';

// The editor brings Monaco with it, which most visits never need.
const SpecModal = lazy(() => import('@/features/spec/SpecModal'));

const sections = [
  ['requests', 'Requests'],
  ['schemas', 'Schemas'],
  ['environments', 'Environments'],
  ['changelog', 'Changelog'],
] as const;
type Section = (typeof sections)[number][0];
type Overlay = 'new' | 'import' | 'export' | 'access' | 'spec' | 'project';

/** The editor is a large download, so something has to answer the click while it arrives. */
function EditorLoading({ onClose }: { onClose: () => void }) {
  return (
    <Modal title="OpenAPI" onClose={onClose}>
      <div className="modal-body">
        <p className="empty" role="status">
          Loading the editor…
        </p>
      </div>
    </Modal>
  );
}

/** One project: its sections, and the tools in the dock. */
function Workspace({ projectId }: { projectId: string }) {
  const { documents, projects } = useGateways();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [overlay, setOverlay] = useState<Overlay | null>(null);
  const permissions = usePermissions(projectId);
  const { canEdit } = permissions;
  const project = useQuery({
    queryKey: queryKeys.projects.detail(projectId),
    queryFn: ({ signal }) => projects.get(projectId, signal),
  });
  const document = useQuery(documentQuery(documents, projectId));
  const section: Section =
    sections.find(([key]) => key === params.get('section'))?.[0] ?? 'requests';
  const close = () => setOverlay(null);
  const open = (next: Section) => setParams(next === 'requests' ? {} : { section: next });
  const toggle = (next: Overlay) => setOverlay(overlay === next ? null : next);
  const name = project.data?.name ?? '';

  return (
    <>
      <Brand project={project.data?.name} />
      <AccountBar>
        <InboxBell />
      </AccountBar>
      <nav className="floating sections" aria-label="Sections">
        {sections.map(([key, label]) => (
          <button
            key={key}
            type="button"
            aria-current={section === key ? 'page' : undefined}
            onClick={() => open(key)}
          >
            {label}
          </button>
        ))}
      </nav>

      {project.isError ? (
        <div className="empty pt-40">
          <ErrorText errors={[project.error]} />
          <Link className="link-button" to="/">
            Go to your projects
          </Link>
        </div>
      ) : section === 'requests' ? (
        <RequestsSection
          projectId={projectId}
          project={project.data}
          canEdit={canEdit}
          canModerate={permissions.canModerate}
          adding={overlay === 'new'}
          onAdd={() => setOverlay('new')}
          onAddingDone={close}
          onImport={() => setOverlay('import')}
        />
      ) : (
        <main className="section-page">
          {section === 'schemas' ? (
            <SchemasSection projectId={projectId} projectName={name} canEdit={canEdit} />
          ) : section === 'environments' ? (
            <EnvironmentsSection projectId={projectId} allowed={permissions.canReadEnvironments} />
          ) : (
            <ChangelogSection projectId={projectId} />
          )}
        </main>
      )}

      {overlay === 'import' ? <ImportDrawer projectId={projectId} onClose={close} /> : null}
      {overlay === 'export' ? <ExportDrawer projectId={projectId} onClose={close} /> : null}
      {overlay === 'access' ? (
        <AccessDrawer
          projectId={projectId}
          canManage={permissions.canManageAccess}
          onClose={close}
        />
      ) : null}
      {overlay === 'spec' ? (
        <Suspense fallback={<EditorLoading onClose={close} />}>
          <SpecModal projectId={projectId} projectName={name} canEdit={canEdit} onClose={close} />
        </Suspense>
      ) : null}
      {overlay === 'project' && project.data !== undefined && !document.isPending ? (
        <ProjectModal
          project={project.data}
          servers={document.data?.model.servers ?? []}
          canDelete={permissions.canDeleteProject}
          canMove={permissions.canManageAccess}
          onClose={close}
          onSaved={close}
          onDeleted={() => void navigate('/', { replace: true })}
        />
      ) : null}

      <nav className="floating dock" aria-label="Project">
        <Link to="/">
          <Orbit className="size-4" />
          Universe
        </Link>
        <button
          type="button"
          aria-current={section === 'requests' ? 'page' : undefined}
          onClick={() => {
            close();
            open('requests');
          }}
        >
          <LayoutGrid className="size-4" />
          Requests
        </button>
        {canEdit ? (
          <>
            <button
              type="button"
              className="dock-main"
              onClick={() => {
                open('requests');
                setOverlay('new');
              }}
            >
              <Plus className="size-4" />
              New request
            </button>
            <button type="button" onClick={() => toggle('import')}>
              <Upload className="size-4" />
              Import
            </button>
          </>
        ) : null}
        <button type="button" onClick={() => toggle('export')}>
          <Download className="size-4" />
          Export
        </button>
        <button type="button" onClick={() => toggle('access')}>
          <Users className="size-4" />
          Access
        </button>
        <button type="button" onClick={() => toggle('spec')}>
          <FileCode className="size-4" />
          {canEdit ? 'Edit OpenAPI' : 'OpenAPI'}
        </button>
        {permissions.canUpdateProject ? (
          <button type="button" onClick={() => toggle('project')}>
            <Settings className="size-4" />
            Project
          </button>
        ) : null}
      </nav>
    </>
  );
}

/** Keyed by project, so nothing typed or opened in one carries over to another. */
function WorkspacePage() {
  const { projectId = '' } = useParams();
  return <Workspace key={projectId} projectId={projectId} />;
}

export default WorkspacePage;
