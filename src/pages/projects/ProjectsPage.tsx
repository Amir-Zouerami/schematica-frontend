import { useQuery } from '@tanstack/react-query';
import { ArrowRight, FolderOpen } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';

import { projectRoute } from '@/app/router/routeConfig';
import { PendingInvitations } from '@/features/invitations/ui/PendingInvitations';
import { listProjects, projectKeys } from '@/features/projects/api/projectApi';
import { CreateProjectDialog } from '@/features/projects/ui/CreateProjectDialog';
import { describeError } from '@/shared/api/errors';
import { formatDate } from '@/shared/lib/formatDate';
import { Alert } from '@/shared/ui/alert';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import { Skeleton } from '@/shared/ui/skeleton';

function ProjectsPage() {
  const [page, setPage] = useState(1);
  const projects = useQuery({
    queryKey: projectKeys.list(page),
    queryFn: ({ signal }) => listProjects(page, signal),
    placeholderData: (previous) => previous,
  });

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Projects</h1>
          <p className="text-muted-foreground">
            Every API you document, review, or share lives in a project.
          </p>
        </div>
        <CreateProjectDialog />
      </header>

      <PendingInvitations />

      {projects.isError ? <Alert tone="danger">{describeError(projects.error)}</Alert> : null}

      {projects.isPending ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }, (_, index) => (
            <Skeleton key={index} className="h-36 rounded-2xl" />
          ))}
        </div>
      ) : null}

      {projects.data !== undefined && projects.data.items.length === 0 ? (
        <Card className="luma-subtle-panel">
          <CardHeader className="items-center text-center">
            <FolderOpen className="size-8 text-muted-foreground" />
            <CardTitle>No projects yet</CardTitle>
            <CardDescription>
              Create a project, then import an OpenAPI file or a cURL command to get started.
            </CardDescription>
          </CardHeader>
        </Card>
      ) : null}

      {projects.data !== undefined && projects.data.items.length > 0 ? (
        <>
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {projects.data.items.map((project) => (
              <li key={project.id}>
                <Link to={projectRoute(project.id, 'docs')} className="block h-full">
                  <Card className="luma-subtle-panel h-full transition-colors hover:border-primary/60">
                    <CardHeader>
                      <div className="flex items-start justify-between gap-2">
                        <CardTitle className="line-clamp-1" dir="auto">
                          {project.name}
                        </CardTitle>
                        <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
                      </div>
                      <CardDescription className="line-clamp-2 min-h-10" dir="auto">
                        {project.description ?? 'No description.'}
                      </CardDescription>
                      <div className="flex items-center gap-2 pt-2 text-xs text-muted-foreground">
                        <Badge variant="secondary">{project.validation.lintPolicy}</Badge>
                        Updated {formatDate(project.updatedAt)}
                      </div>
                    </CardHeader>
                  </Card>
                </Link>
              </li>
            ))}
          </ul>
          {projects.data.meta.totalPages > 1 ? (
            <nav className="flex items-center justify-center gap-3" aria-label="Pagination">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
              >
                Previous
              </Button>
              <span className="text-sm text-muted-foreground">
                Page {projects.data.meta.page} of {projects.data.meta.totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= projects.data.meta.totalPages}
                onClick={() => setPage(page + 1)}
              >
                Next
              </Button>
            </nav>
          ) : null}
        </>
      ) : null}
    </div>
  );
}

export default ProjectsPage;
