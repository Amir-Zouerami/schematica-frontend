import { useQuery } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

import type { Project, ProjectScope } from '@/entities/project/projectGateway';

import { documentQuery } from '@/entities/api-document/documentQuery';
import { useGateways } from '@/entities/gateways/gateways';
import { namespacesQuery } from '@/entities/namespace/queries';
import { useSessionStore } from '@/entities/session/sessionStore';
import { PendingInvitations } from '@/features/access/PendingInvitations';
import { UnconfirmedEmail } from '@/features/account/UnconfirmedEmail';
import { InboxBell } from '@/features/notifications/InboxBell';
import { MoveProjectModal } from '@/features/projects/MoveProjectModal';
import { ProjectModal } from '@/features/projects/ProjectModal';
import { NamespaceRail } from '@/pages/universe/NamespaceRail';
import { UniverseCanvas } from '@/pages/universe/UniverseCanvas';
import { queryKeys } from '@/shared/api/queryKeys';
import { projectRoute } from '@/shared/lib/projectRoute';
import { ErrorText } from '@/shared/ui/porcelain/ErrorText';
import { Modal } from '@/shared/ui/porcelain/Modal';
import { AccountBar } from '@/widgets/chrome/AccountBar';
import { Brand } from '@/widgets/chrome/Brand';

/** Every project as a circle. */
function UniversePage() {
  const { namespaces: namespaceGateway, projects: gateway } = useGateways();
  const namespaces = useQuery(namespacesQuery(namespaceGateway));
  const user = useSessionStore((state) => state.user);
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [page, setPage] = useState(1);
  const [scope, setScope] = useState<ProjectScope>('mine');
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const [moving, setMoving] = useState<Project | null>(null);
  const projects = useQuery({
    queryKey: queryKeys.projects.list(scope, page),
    queryFn: ({ signal }) => gateway.list(page, scope, signal),
    placeholderData: (previous) => previous,
  });
  const totalPages = projects.data?.meta.totalPages ?? 1;
  const isAdmin = user?.systemRole === 'admin';
  const canCreate = user?.systemRole !== 'guest';

  const namespaceList = namespaces.data ?? [];
  const allProjects = projects.data?.items ?? [];
  const namespaceCounts = new Map<string, number>();
  for (const project of allProjects) {
    namespaceCounts.set(project.namespaceId, (namespaceCounts.get(project.namespaceId) ?? 0) + 1);
  }
  const rawNamespaceParam = params.get('namespace');
  const firstNamespaceWithProjects =
    namespaceList.find((ns) => (namespaceCounts.get(ns.id) ?? 0) > 0)?.id ??
    namespaceList[0]?.id ??
    null;
  const isExplicitAll = rawNamespaceParam === 'all';
  const paramMatchesNamespace =
    rawNamespaceParam !== null &&
    rawNamespaceParam !== 'all' &&
    namespaceList.some((ns) => ns.id === rawNamespaceParam);
  // Default to a single namespace (never "all") so crowded instances stay focused.
  const selectedNamespaceId = isExplicitAll
    ? null
    : paramMatchesNamespace
      ? rawNamespaceParam
      : firstNamespaceWithProjects;
  const visibleProjects =
    isExplicitAll || (namespaces.data !== undefined && namespaceList.length === 0)
      ? allProjects
      : selectedNamespaceId === null
        ? []
        : allProjects.filter((project) => project.namespaceId === selectedNamespaceId);

  const selectNamespace = (namespaceId: string | null) => {
    setParams({ namespace: namespaceId === null ? 'all' : namespaceId }, { replace: true });
  };

  const choose = (next: ProjectScope) => {
    setScope(next);
    setPage(1);
  };

  return (
    <>
      <Brand />
      <AccountBar>
        <InboxBell />
      </AccountBar>
      <main>
        <UniverseCanvas
          // A different list starts fitted to the screen again.
          key={`${scope}:${page}:${selectedNamespaceId ?? 'all'}`}
          projects={visibleProjects}
          namespaces={namespaces.data ?? []}
          isAllView={selectedNamespaceId === null}
          onEdit={setEditing}
          onMove={setMoving}
        />
        <NamespaceRail
          namespaces={namespaces.data ?? []}
          counts={namespaceCounts}
          totalProjects={allProjects.length}
          selectedId={selectedNamespaceId}
          onSelect={selectNamespace}
        />
        <div className="universe-notices">
          <UnconfirmedEmail />
          <PendingInvitations />
          <ErrorText errors={[projects.error]} />
        </div>
        {projects.isPending || (!isExplicitAll && namespaces.isPending) ? (
          <p className="empty universe-empty">Loading projects…</p>
        ) : null}
        {projects.data !== undefined &&
        (isExplicitAll || !namespaces.isPending) &&
        visibleProjects.length === 0 ? (
          <div className="empty universe-empty">
            <p>
              {selectedNamespaceId !== null
                ? 'No projects in this namespace on this page.'
                : canCreate
                  ? 'No projects yet. Create one with the button below.'
                  : 'No projects yet. Ask a project owner to give you access.'}
            </p>
            {selectedNamespaceId !== null ? (
              <button
                type="button"
                className="link-button mt-2"
                onClick={() => selectNamespace(null)}
              >
                Show all namespaces
              </button>
            ) : null}
          </div>
        ) : null}
      </main>
      <nav className="floating dock" aria-label="Main">
        <button
          type="button"
          aria-current={scope === 'mine' ? 'page' : undefined}
          onClick={() => choose('mine')}
        >
          Universe
        </button>
        {isAdmin ? (
          <button
            type="button"
            aria-current={scope === 'all' ? 'page' : undefined}
            onClick={() => choose('all')}
          >
            All projects
          </button>
        ) : null}
        {canCreate ? (
          <button type="button" className="dock-main" onClick={() => setCreating(true)}>
            <Plus className="size-4" />
            New project
          </button>
        ) : null}
        {totalPages > 1 ? (
          <>
            <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)}>
              Previous
            </button>
            <span className="px-1 text-sm text-[var(--dim)]">
              {page} / {totalPages}
            </span>
            <button type="button" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
              Next
            </button>
          </>
        ) : null}
      </nav>
      {creating ? (
        <ProjectModal
          project={null}
          servers={[]}
          canDelete={false}
          canMove
          onClose={() => setCreating(false)}
          onSaved={(project) => void navigate(projectRoute(project.id))}
        />
      ) : null}
      {editing !== null ? <EditProject project={editing} onClose={() => setEditing(null)} /> : null}
      {moving !== null ? <MoveProject project={moving} onClose={() => setMoving(null)} /> : null}
    </>
  );
}

/** Moving a project is an owner's to do: this asks first, and says so when it is not yours. */
function MoveProject({ project, onClose }: { project: Project; onClose: () => void }) {
  const { access } = useGateways();
  const mine = useQuery({
    queryKey: queryKeys.access.mine(project.id),
    queryFn: ({ signal }) => access.mine(project.id, signal),
  });
  if (mine.data === undefined) return null;
  if (!mine.data.permissions.includes('project.members.manage')) {
    return (
      <Modal title="Move project" onClose={onClose}>
        <p className="modal-body">
          Only an owner of this project can move it to another namespace.
        </p>
      </Modal>
    );
  }
  return <MoveProjectModal project={project} onMoved={onClose} onClose={onClose} />;
}

/** Loads what the dialog needs about a project picked from its circle. */
function EditProject({ project, onClose }: { project: Project; onClose: () => void }) {
  const { access, documents } = useGateways();
  const mine = useQuery({
    queryKey: queryKeys.access.mine(project.id),
    queryFn: ({ signal }) => access.mine(project.id, signal),
  });
  const document = useQuery({ ...documentQuery(documents, project.id), staleTime: 0 });
  // The dialog keeps what it opens with, so it waits for the servers as they are now.
  if (mine.data === undefined || !document.isFetchedAfterMount) return null;
  const permissions = mine.data.permissions;
  if (!permissions.includes('project.update')) {
    return (
      <Modal title="Project" onClose={onClose}>
        <p className="modal-body">Only owners and editors can change this project.</p>
      </Modal>
    );
  }
  return (
    <ProjectModal
      project={project}
      servers={document.data?.model.servers ?? []}
      canDelete={permissions.includes('project.delete')}
      canMove={permissions.includes('project.members.manage')}
      onClose={onClose}
      onSaved={onClose}
      onDeleted={onClose}
    />
  );
}

export default UniversePage;
