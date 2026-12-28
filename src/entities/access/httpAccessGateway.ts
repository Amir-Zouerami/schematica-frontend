import { z } from 'zod';

import type {
  AccessGateway,
  Invitation,
  MyAccess,
  PendingInvitation,
  VersionedAccessList,
} from '@/entities/access/accessGateway';

import { type HttpClient, ifMatch } from '@/shared/api/httpClient';

const role = z.enum(['owner', 'editor', 'viewer']);

const accessSchema: z.ZodType<VersionedAccessList> = z.object({
  etag: z.string(),
  members: z.array(z.object({ userId: z.string(), role })),
  teams: z.array(z.object({ teamId: z.string(), role })),
  deniedUserIds: z.array(z.string()),
  inherited: z.object({
    namespaceId: z.string(),
    namespaceName: z.string(),
    members: z.array(z.object({ userId: z.string(), role })),
    teams: z.array(z.object({ teamId: z.string(), role })),
  }),
});

const mineSchema: z.ZodType<MyAccess> = z.object({
  role: role.nullable(),
  permissions: z.array(z.string()),
});

const invitationSchema: z.ZodType<Invitation> = z.object({
  id: z.string(),
  email: z.string(),
  role,
  status: z.enum(['pending', 'accepted', 'revoked', 'expired']),
  expiresAt: z.string(),
});

const pendingSchema: z.ZodType<PendingInvitation> = z.object({
  id: z.string(),
  projectName: z.string(),
  role,
  inviter: z.object({ displayName: z.string() }),
  expiresAt: z.string(),
});

export function createHttpAccessGateway(http: HttpClient): AccessGateway {
  const project = (projectId: string) => `/projects/${projectId}`;
  return {
    mine: async (projectId, signal) =>
      (await http.read(`${project(projectId)}/access/me`, mineSchema, { signal })).data,
    get: async (projectId, signal) =>
      (await http.read(`${project(projectId)}/access`, accessSchema, { signal })).data,
    replace: async (projectId, etag, access) =>
      (
        await http.read(`${project(projectId)}/access`, accessSchema, {
          method: 'PUT',
          headers: ifMatch(etag),
          body: {
            members: access.members.map((member) => ({ ...member })),
            teams: access.teams.map((team) => ({ ...team })),
            deniedUserIds: [...access.deniedUserIds],
          },
        })
      ).data,
    invitations: async (projectId, signal) =>
      (
        await http.read(
          `${project(projectId)}/invitations`,
          z.object({ items: z.array(invitationSchema) }),
          { signal },
        )
      ).data.items,
    invite: async (projectId, email, invitedRole) => {
      await http.send(`${project(projectId)}/invitations`, {
        method: 'POST',
        body: { email, role: invitedRole },
      });
    },
    revokeInvitation: async (projectId, invitationId) => {
      await http.send(`${project(projectId)}/invitations/${invitationId}`, { method: 'DELETE' });
    },
    myInvitations: async (signal) =>
      (
        await http.read('/invitations/pending', z.object({ items: z.array(pendingSchema) }), {
          signal,
        })
      ).data.items,
    accept: async (invitationId) => {
      await http.send(`/invitations/${invitationId}/accept`, { method: 'POST' });
    },
  };
}
