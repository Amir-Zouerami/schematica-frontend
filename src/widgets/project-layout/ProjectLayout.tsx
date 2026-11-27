import { useQuery } from '@tanstack/react-query';
import { BookOpen, Download, PencilRuler, Settings, Upload } from 'lucide-react';
import { NavLink, Outlet, useParams } from 'react-router-dom';

import { projectRoute } from '@/app/router/routeConfig';
import { getProject, projectKeys } from '@/features/projects/api/projectApi';
import { describeError } from '@/shared/api/errors';
import { cn } from '@/shared/lib/cn';
import { Alert } from '@/shared/ui/alert';
import { Skeleton } from '@/shared/ui/skeleton';

const surfaces = [
  { key: 'docs', label: 'Docs', icon: BookOpen },
  { key: 'editor', label: 'Editor', icon: PencilRuler },
  { key: 'imports', label: 'Import', icon: Upload },
  { key: 'exports', label: 'Export', icon: Download },
  { key: 'settings', label: 'Settings', icon: Settings },
] as const;

/** Frames every project screen with its name and the surfaces a project offers. */
export function ProjectLayout() {
  const { projectId = '' } = useParams();
  const project = useQuery({
    queryKey: projectKeys.detail(projectId),
    queryFn: ({ signal }) => getProject(projectId, signal),
    enabled: projectId.length > 0,
  });

  if (project.isError) return <Alert tone="danger">{describeError(project.error)}</Alert>;

  return (
    <div className="space-y-5">
      <header className="space-y-3">
        {project.data === undefined ? (
          <Skeleton className="h-9 w-64" />
        ) : (
          <div>
            <h1 className="text-2xl font-semibold tracking-tight" dir="auto">
              {project.data.name}
            </h1>
            {project.data.description !== null ? (
              <p className="text-sm text-muted-foreground" dir="auto">
                {project.data.description}
              </p>
            ) : null}
          </div>
        )}
        <nav aria-label="Project" className="flex flex-wrap gap-1 border-b">
          {surfaces.map(({ key, label, icon: Icon }) => (
            <NavLink
              key={key}
              to={projectRoute(projectId, key)}
              className={({ isActive }) =>
                cn(
                  '-mb-px flex items-center gap-2 border-b-2 px-3 py-2 text-sm transition-colors',
                  isActive
                    ? 'border-primary text-foreground'
                    : 'border-transparent text-muted-foreground hover:text-foreground',
                )
              }
            >
              <Icon className="size-4" />
              {label}
            </NavLink>
          ))}
        </nav>
      </header>
      <Outlet context={{ project: project.data }} />
    </div>
  );
}
