import { z } from 'zod';

import type {
  Namespace,
  NamespaceAccess,
  NamespaceGateway,
} from '@/entities/namespace/namespaceGateway';

import { type HttpClient, ifMatch } from '@/shared/api/httpClient';

const role = z.enum(['owner', 'editor', 'viewer']);

const namespaceSchema: z.ZodType<Namespace> = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  openCreation: z.boolean(),
  isDefault: z.boolean(),
  canCreateProjects: z.boolean(),
  etag: z.string(),
});

const accessSchema: z.ZodType<NamespaceAccess> = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  openCreation: z.boolean(),
  isDefault: z.boolean(),
  canCreateProjects: z.boolean(),
  etag: z.string(),
  members: z.array(z.object({ userId: z.string(), role })),
  teams: z.array(z.object({ teamId: z.string(), role })),
});

export function createHttpNamespaceGateway(http: HttpClient): NamespaceGateway {
  const bodyOf = (input: Parameters<NamespaceGateway['create']>[0]) => ({
    name: input.name.trim(),
    description: input.description.trim(),
    openCreation: input.openCreation,
    members: input.members.map((member) => ({ ...member })),
    teams: input.teams.map((team) => ({ ...team })),
  });
  return {
    list: async (signal) =>
      (await http.read('/namespaces', z.object({ items: z.array(namespaceSchema) }), { signal }))
        .data.items,
    listWithAccess: async (signal) =>
      (
        await http.read('/admin/namespaces', z.object({ items: z.array(accessSchema) }), {
          signal,
        })
      ).data.items,
    create: async (input) =>
      (await http.read('/admin/namespaces', accessSchema, { method: 'POST', body: bodyOf(input) }))
        .data,
    update: async (namespace, input) => {
      await http.send(`/admin/namespaces/${namespace.id}`, {
        method: 'PATCH',
        headers: ifMatch(namespace.etag),
        body: bodyOf(input),
      });
    },
    remove: async (namespaceId) => {
      await http.send(`/admin/namespaces/${namespaceId}`, { method: 'DELETE' });
    },
  };
}
