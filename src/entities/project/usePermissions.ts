import { useQuery } from '@tanstack/react-query';

import { useSessionStore } from '@/entities/session/sessionStore';
import { listMembers, memberKeys } from '@/features/members/api/memberApi';

/** What the signed-in person may do in a project. The server enforces the same rules. */
export function usePermissions(projectId: string) {
  const user = useSessionStore((state) => state.user);
  const members = useQuery({
    queryKey: memberKeys.members(projectId),
    queryFn: ({ signal }) => listMembers(projectId, signal),
  });
  const role = members.data?.find((member) => member.userId === user?.id)?.role;
  const isAdmin = user?.systemRole === 'admin';
  return {
    canEdit: isAdmin || role === 'owner' || role === 'editor',
    canManage: isAdmin || role === 'owner',
  };
}
