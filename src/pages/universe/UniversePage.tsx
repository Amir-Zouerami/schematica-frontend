import { useQuery } from '@tanstack/react-query';
import { MoreHorizontal, Plus, Shield } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';

import { projectRoute } from '@/app/router/routeConfig';
import { useSessionStore } from '@/entities/session/sessionStore';
import { PendingInvitations } from '@/features/invitations/ui/PendingInvitations';
import { listProjects, projectKeys } from '@/features/projects/api/projectApi';
import { CreateProjectDialog } from '@/features/projects/ui/CreateProjectDialog';
import { orbStyle } from '@/pages/universe/orbLayout';
import { describeError } from '@/shared/api/errors';
import { formatDate } from '@/shared/lib/formatDate';
import { Alert } from '@/shared/ui/alert';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu';
import { AccountBar } from '@/widgets/chrome/AccountBar';
import { Brand } from '@/widgets/chrome/Brand';

/** Every project as a circle. */
function UniversePage() {
  const [page, setPage] = useState(1);
  const isAdmin = useSessionStore((state) => state.user?.systemRole === 'admin');
  const projects = useQuery({
    queryKey: projectKeys.list(page),
    queryFn: ({ signal }) => listProjects(page, signal),
    placeholderData: (previous) => previous,
  });
  const totalPages = projects.data?.meta.totalPages ?? 1;

  return (
    <>
      <Brand />
      <AccountBar />
      <main className="universe">
        <div className="mx-auto max-w-xl">
          <PendingInvitations />
          {projects.isError ? <Alert tone="danger">{describeError(projects.error)}</Alert> : null}
        </div>
        {projects.isPending ? <p className="empty">Loading projects…</p> : null}
        {projects.data?.items.length === 0 ? (
          <p className="empty">No projects yet. Create one with the button below.</p>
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
                      {project.description ?? 'No description.'}
                    </p>
                  </DropdownMenuLabel>
                  <DropdownMenuItem asChild>
                    <Link to={projectRoute(project.id)}>View</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to={projectRoute(project.id, 'settings')}>Edit or delete project</Link>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </li>
          ))}
        </ul>
      </main>
      <nav className="floating dock" aria-label="Main">
        <Link to="/" aria-current="page">
          Universe
        </Link>
        <CreateProjectDialog
          trigger={
            <button type="button" className="dock-main">
              <Plus className="size-4" />
              New project
            </button>
          }
        />
        {isAdmin ? (
          <Link to="/admin">
            <Shield className="size-4" />
            Admin
          </Link>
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
    </>
  );
}

export default UniversePage;
