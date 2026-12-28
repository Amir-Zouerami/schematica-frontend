import type { Project, ProjectInput } from '@/entities/project/projectGateway';

import { ApiError, describeError } from '@/shared/api/errors';

interface ServerRow {
  url: string;
  description: string;
}

const sameServers = (a: readonly ServerRow[], b: readonly ServerRow[]) =>
  JSON.stringify(a.map((s) => [s.url.trim(), s.description])) ===
  JSON.stringify(b.map((s) => [s.url.trim(), s.description]));

/** Whether the project dialog holds changes that are not saved yet. Rows left blank do not count. */
export function hasUnsavedChanges(
  project: Project,
  input: ProjectInput,
  servers: readonly ServerRow[],
  savedServers: readonly ServerRow[],
): boolean {
  const links = input.links.filter((link) => link.name.trim() !== '' || link.url.trim() !== '');
  return (
    input.name !== project.name ||
    input.description !== (project.description ?? '') ||
    input.validation.lintPolicy !== project.validation.lintPolicy ||
    JSON.stringify(links) !== JSON.stringify(project.links) ||
    !sameServers(
      servers.filter((server) => server.url.trim() !== ''),
      savedServers,
    )
  );
}

/** Why a move failed, in terms of moving: a taken name is the one thing the dialog cannot change. */
export function describeMoveFailure(error: unknown, destination: string | undefined): string {
  if (error instanceof ApiError && error.status === 409) {
    return `${destination === undefined ? 'The other namespace' : `“${destination}”`} already has a project with this name. Rename this project first, then move it.`;
  }
  return describeError(error);
}
