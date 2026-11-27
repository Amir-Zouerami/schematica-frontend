import { z } from 'zod';

import { projectRoleSchema } from '@/features/projects/api/projectSchemas';
import { apiRequest, requestValidated } from '@/shared/api/apiClient';

const myInvitationsSchema = z.object({
  items: z.array(
    z.object({
      id: z.string(),
      projectName: z.string(),
      role: projectRoleSchema,
      inviter: z.object({ displayName: z.string() }),
      expiresAt: z.string(),
    }),
  ),
});

export const myInvitationKeys = {
  pending: ['my-invitations'] as const,
};

export async function listMyInvitations(signal?: AbortSignal) {
  return (await requestValidated('/invitations/pending', myInvitationsSchema, { signal })).data
    .items;
}

export async function acceptInvitation(invitationId: string): Promise<void> {
  await apiRequest(`/invitations/${invitationId}/accept`, { method: 'POST' });
}
