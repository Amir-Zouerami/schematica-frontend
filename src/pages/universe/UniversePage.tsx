import { useQuery } from '@tanstack/react-query';
import { MoreHorizontal, Plus } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import type { Project, ProjectScope } from '@/entities/project/projectGateway';

import { documentQuery } from '@/entities/api-document/documentQuery';
import { useGateways } from '@/entities/gateways/gateways';
import { useSessionStore } from '@/entities/session/sessionStore';
import { PendingInvitations } from '@/features/access/PendingInvitations';
import { UnconfirmedEmail } from '@/features/account/UnconfirmedEmail';
import { InboxBell } from '@/features/notifications/InboxBell';
import { ProjectModal } from '@/features/projects/ProjectModal';
import { orbStyle } from '@/pages/universe/orbLayout';
import { queryKeys } from '@/shared/api/queryKeys';
import { formatDate } from '@/shared/lib/formatDate';
import { projectRoute } from '@/shared/lib/projectRoute';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu';
import { ErrorText } from '@/shared/ui/porcelain/ErrorText';
import { Modal } from '@/shared/ui/porcelain/Modal';
import { AccountBar } from '@/widgets/chrome/AccountBar';
import { Brand } from '@/widgets/chrome/Brand';

/** Every project as a circle. */
function UniversePage() {
  const { projects: gateway } = useGateways();
  const user = useSessionStore((state) => state.user);
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [scope, setScope] = useState<ProjectScope>('mine');
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const projects = useQuery({
    queryKey: queryKeys.projects.list(scope, page),
    queryFn: ({ signal }) => gateway.list(page, scope, signal),
    placeholderData: (previous) => previous,
  });
  const totalPages = projects.data?.meta.totalPages ?? 1;
  const isAdmin = user?.systemRole === 'admin';
  const canCreate = user?.systemRole !== 'guest';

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
      <main className="universe">
        <div className="mx-auto max-w-xl">
          <UnconfirmedEmail />
          <PendingInvitations />
          <ErrorText errors={[projects.error]} />
        </div>
        {projects.isPending ? <p className="empty">Loading projects…</p> : null}
        {projects.data?.items.length === 0 ? (
          <p className="empty">
            {canCreate
              ? 'No projects yet. Create one with the button below.'
              : 'No projects yet. Ask a project owner to give you access.'}
          </p>
        ) : null}
        <ul className="galaxy">
          {projects.data?.items.map((project, index) => (
            <li key={project.id} className="orb-slot" style={orbStyle(index)}>
              <Link to={projectRoute(project.id)} className="orb">
                <span className="orb-label">
                  <bdi className="orb-name">{project.name}</bdi>
                  <span className="orb-note">Updated {formatDate(project.updatedAt)}</span>
                </span>
              </Link>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="icon-button orb-more"
                    aria-label={`Actions for ${project.name}`}
                  >
                    <MoreHorizontal />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-64">
                  <DropdownMenuLabel>
                    <bdi>{project.name}</bdi>
                    <p className="mt-1 line-clamp-3 text-xs font-normal text-muted-foreground">
                      {project.description ?? 'No description provided.'}
                    </p>
                  </DropdownMenuLabel>
                  <DropdownMenuItem asChild>
                    <Link to={projectRoute(project.id)}>View</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => setEditing(project)}>
                    Edit or delete project
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </li>
          ))}
        </ul>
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
          onClose={() => setCreating(false)}
          onSaved={(project) => void navigate(projectRoute(project.id))}
        />
      ) : null}
      {editing !== null ? <EditProject project={editing} onClose={() => setEditing(null)} /> : null}
    </>
  );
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
      onClose={onClose}
      onSaved={onClose}
      onDeleted={onClose}
    />
  );
}

export default UniversePage;
