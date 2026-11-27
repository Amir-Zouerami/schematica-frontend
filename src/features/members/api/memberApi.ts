import { z } from 'zod';

import { type ProjectRole, projectRoleSchema } from '@/features/projects/api/projectSchemas';
import { apiRequest, requestValidated } from '@/shared/api/apiClient';

const membershipSchema = z.object({
  projectId: z.string(),
  userId: z.string(),
  role: projectRoleSchema,
  createdAt: z.string(),
});
const memberSchema = membershipSchema.extend({
  displayName: z.string().nullable(),
  email: z.string().nullable(),
});
const memberListSchema = z.object({ items: z.array(memberSchema) });

const invitationSchema = z.object({
  id: z.string(),
  email: z.string(),
  role: projectRoleSchema,
  status: z.enum(['pending', 'accepted', 'revoked', 'expired']),
  expiresAt: z.string(),
  createdAt: z.string(),
});
const invitationListSchema = z.object({ items: z.array(invitationSchema) });

export const memberKeys = {
  members: (projectId: string) => ['members', projectId] as const,
  invitations: (projectId: string) => ['invitations', projectId] as const,
};

export async function listMembers(projectId: string, signal?: AbortSignal) {
  return (
    await requestValidated(`/projects/${projectId}/memberships`, memberListSchema, { signal })
  ).data.items;
}

export async function setMemberRole(projectId: string, userId: string, role: ProjectRole) {
  return (
    await requestValidated(`/projects/${projectId}/memberships/${userId}`, membershipSchema, {
      method: 'PUT',
      body: { role },
    })
  ).data;
}

export async function removeMember(projectId: string, userId: string): Promise<void> {
  await apiRequest(`/projects/${projectId}/memberships/${userId}`, { method: 'DELETE' });
}

export async function listInvitations(projectId: string, signal?: AbortSignal) {
  return (
    await requestValidated(`/projects/${projectId}/invitations`, invitationListSchema, { signal })
  ).data.items;
}

export async function inviteMember(projectId: string, email: string, role: ProjectRole) {
  return (
    await requestValidated(`/projects/${projectId}/invitations`, invitationSchema, {
      method: 'POST',
      body: { email, role },
    })
  ).data;
}

export async function revokeInvitation(projectId: string, invitationId: string): Promise<void> {
  await apiRequest(`/projects/${projectId}/invitations/${invitationId}`, { method: 'DELETE' });
}
