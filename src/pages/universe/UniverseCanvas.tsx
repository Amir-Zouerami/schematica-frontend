import { MoreHorizontal } from 'lucide-react';
import { type CSSProperties, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';

import type { Namespace } from '@/entities/namespace/namespaceGateway';
import type { Project } from '@/entities/project/projectGateway';

import { layoutNamespaces, universeColumns } from '@/pages/universe/orbLayout';
import { formatDate } from '@/shared/lib/formatDate';
import { projectRoute } from '@/shared/lib/projectRoute';
import { usePanZoom } from '@/shared/ui/canvas/usePanZoom';
import { ZoomControls } from '@/shared/ui/canvas/ZoomControls';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu';

interface UniverseCanvasProps {
  /** In the order they are shown, which keeps each namespace's projects together. */
  projects: readonly Project[];
  namespaces: readonly Namespace[];
  /** True when the user explicitly chose "All namespaces". */
  isAllView?: boolean;
  onEdit: (project: Project) => void;
  onMove: (project: Project) => void;
}

/** Every project as a circle, on a canvas that is dragged and zoomed rather than scrolled. */
export function UniverseCanvas({
  projects,
  namespaces,
  isAllView = false,
  onEdit,
  onMove,
}: UniverseCanvasProps) {
  const [screenWidth] = useState(() => window.innerWidth);
  const groups = useMemo(() => groupByNamespace(projects, namespaces), [projects, namespaces]);
  const ordered = useMemo(() => groups.flatMap((group) => group.projects), [groups]);
  const columns = universeColumns(
    Math.max(0, ...groups.map((g) => g.projects.length)),
    screenWidth,
  );
  const layout = useMemo(
    () =>
      layoutNamespaces(
        groups.map((group) => group.projects.length),
        columns,
      ),
    [groups, columns],
  );
  // Names stay readable on a phone, where the circles are dragged through one by one.
  const { ref, view, handlers, fit, zoomBy, show } = usePanZoom(
    layout,
    null,
    columns === 1 ? 0.85 : 0.6,
  );

  return (
    <>
      <div
        ref={ref}
        className="stage universe"
        style={{ backgroundPosition: `${view.x}px ${view.y}px` }}
        {...handlers}
      >
        <ul
          className="world"
          style={{
            width: layout.width,
            height: layout.height,
            transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom})`,
          }}
        >
          {groups.map((group, index) => {
            const place = layout.headings[index];
            if (place === undefined) return null;
            const label =
              isAllView && groups.length === 1 ? 'All namespaces' : group.namespace.name;
            const description =
              isAllView && groups.length === 1
                ? 'Projects across all namespaces.'
                : group.namespace.description;
            return (
              <li
                key={group.namespace.id}
                className="namespace-heading"
                style={{ left: place.x, top: place.y, width: place.width }}
              >
                <bdi className="namespace-name">{label}</bdi>
                {description === null ? null : <bdi className="namespace-note">{description}</bdi>}
              </li>
            );
          })}
          {ordered.map((project, index) => {
            const orb = layout.orbs[index];
            if (orb === undefined) return null;
            const [from, to] = orb.colours;
            const style: CSSProperties & Record<`--${string}`, string> = {
              left: orb.x,
              top: orb.y,
              '--from': from,
              '--to': to,
              '--size': `${orb.size}px`,
            };
            return (
              <li key={project.id} className="orb-slot" style={style}>
                <Link
                  to={projectRoute(project.id)}
                  className="orb"
                  // The browser would otherwise drag the link itself instead of the canvas.
                  draggable={false}
                  onFocus={(event) => {
                    if (event.currentTarget.matches(':focus-visible')) show(orb);
                  }}
                >
                  <span className="orb-label">
                    <bdi className="orb-name">{project.name}</bdi>
                    <span className="orb-note">Updated {formatDate(project.updatedAt)}</span>
                  </span>
                </Link>
                <ProjectMenu project={project} onEdit={onEdit} onMove={onMove} />
              </li>
            );
          })}
        </ul>
      </div>
      {projects.length > 0 ? <ZoomControls zoom={view.zoom} zoomBy={zoomBy} fit={fit} /> : null}
    </>
  );
}

function ProjectMenu({
  project,
  onEdit,
  onMove,
}: {
  project: Project;
  onEdit: (project: Project) => void;
  onMove: (project: Project) => void;
}) {
  return (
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
        <DropdownMenuItem onSelect={() => onEdit(project)}>Edit or delete project</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => onMove(project)}>
          Move to another namespace
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

interface ProjectGroup {
  namespace: Namespace;
  projects: Project[];
}

/** The namespaces that hold something, in the order the server listed their projects. */
function groupByNamespace(
  projects: readonly Project[],
  namespaces: readonly Namespace[],
): ProjectGroup[] {
  const groups = new Map<string, ProjectGroup>();
  for (const project of projects) {
    const group = groups.get(project.namespaceId) ?? {
      // Until the namespaces arrive, a project is shown under a name that says nothing wrong.
      namespace: namespaces.find((entry) => entry.id === project.namespaceId) ?? {
        id: project.namespaceId,
        name: '',
        description: null,
        openCreation: false,
        isDefault: false,
        canCreateProjects: false,
        etag: '',
      },
      projects: [],
    };
    group.projects.push(project);
    groups.set(project.namespaceId, group);
  }
  return [...groups.values()];
}
