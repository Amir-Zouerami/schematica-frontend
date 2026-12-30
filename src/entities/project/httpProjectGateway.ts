import { z } from 'zod';

import type { Project, ProjectGateway, ProjectInput } from '@/entities/project/projectGateway';

import { type HttpClient, ifMatch } from '@/shared/api/httpClient';
import { pageMetaSchema } from '@/shared/api/pageSchema';

const projectSchema: z.ZodType<Project> = z.object({
  id: z.string(),
  namespaceId: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  validation: z.object({ lintPolicy: z.enum(['off', 'warn', 'strict']) }),
  links: z.array(z.object({ name: z.string(), url: z.string() })),
  etag: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

const bodyOf = (input: ProjectInput) => ({
  namespaceId: input.namespaceId,
  name: input.name.trim(),
  description: input.description.trim(),
  validation: { ...input.validation },
  links: input.links.map((link) => ({ ...link })),
});

export function createHttpProjectGateway(http: HttpClient): ProjectGateway {
  return {
    list: async (page, scope, signal) =>
      (
        await http.read(
          '/projects',
          z.object({ items: z.array(projectSchema), meta: pageMetaSchema }),
          { query: { page, pageSize: 12, scope }, signal },
        )
      ).data,
    listAll: async (scope, signal) => {
      const pageSchema = z.object({ items: z.array(projectSchema), meta: pageMetaSchema });
      const first = (
        await http.read('/projects', pageSchema, {
          query: { page: 1, pageSize: 100, scope },
          signal,
        })
      ).data;
      const byId = new Map(first.items.map((item) => [item.id, item]));
      for (let page = 2; page <= first.meta.totalPages; page += 1) {
        const next = (
          await http.read('/projects', pageSchema, {
            query: { page, pageSize: 100, scope },
            signal,
          })
        ).data;
        for (const item of next.items) byId.set(item.id, item);
      }
      return [...byId.values()];
    },
    get: async (projectId, signal) =>
      (await http.read(`/projects/${projectId}`, projectSchema, { signal })).data,
    create: async (input) =>
      (await http.read('/projects', projectSchema, { method: 'POST', body: bodyOf(input) })).data,
    update: async (projectId, etag, input) =>
      (
        await http.read(`/projects/${projectId}`, projectSchema, {
          method: 'PATCH',
          body: bodyOf(input),
          headers: ifMatch(etag),
        })
      ).data,
    move: async (projectId, etag, namespaceId) =>
      (
        await http.read(`/projects/${projectId}`, projectSchema, {
          method: 'PATCH',
          body: { namespaceId },
          headers: ifMatch(etag),
        })
      ).data,
    remove: async (project) => {
      await http.send(`/projects/${project.id}`, {
        method: 'DELETE',
        headers: ifMatch(project.etag),
      });
    },
  };
}
