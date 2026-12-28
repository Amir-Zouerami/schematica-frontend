import { useQuery } from '@tanstack/react-query';

import type { Person } from '@/entities/people/peopleGateway';

import { peopleWithAccess } from '@/entities/access/peopleWithAccess';
import { useGateways } from '@/entities/gateways/gateways';
import { directoryQuery, teamsQuery } from '@/entities/people/queries';
import { queryKeys } from '@/shared/api/queryKeys';

/** What the signed-in person may do in a project. The server enforces the same rules. */
export function usePermissions(projectId: string) {
  const { access } = useGateways();
  const mine = useQuery({
    queryKey: queryKeys.access.mine(projectId),
    queryFn: ({ signal }) => access.mine(projectId, signal),
  });
  const allowed = new Set(mine.data?.permissions);
  return {
    canEdit: allowed.has('api_document.update'),
    canModerate: allowed.has('comment.manage'),
    canImport: allowed.has('import.apply'),
    canManageAccess: allowed.has('project.members.manage'),
    canUpdateProject: allowed.has('project.update'),
    canDeleteProject: allowed.has('project.delete'),
    canManageEnvironments: allowed.has('environment.manage'),
    canReadEnvironments: allowed.has('environment.read'),
  };
}

/** The people who can see a project. */
export function useProjectPeople(projectId: string): Person[] {
  const { access, people } = useGateways();
  const list = useQuery({
    queryKey: queryKeys.access.list(projectId),
    queryFn: ({ signal }) => access.get(projectId, signal),
  });
  const directory = useQuery(directoryQuery(people));
  const teams = useQuery(teamsQuery(people));
  if (list.data === undefined) return [];

  return peopleWithAccess(list.data, teams.data ?? [], directory.data ?? []);
}
