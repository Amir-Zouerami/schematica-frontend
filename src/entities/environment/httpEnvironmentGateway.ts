import { z } from 'zod';

import type {
  Environment,
  EnvironmentGateway,
  EnvironmentInput,
} from '@/entities/environment/environmentGateway';

import { type HttpClient, ifMatch } from '@/shared/api/httpClient';

const environmentSchema: z.ZodType<Environment> = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  variables: z.array(
    z.object({
      key: z.string(),
      value: z.string().nullable(),
      enabled: z.boolean(),
      secret: z.boolean(),
      description: z.string().nullable(),
    }),
  ),
  etag: z.string(),
});

const bodyOf = (input: EnvironmentInput) => ({
  name: input.name,
  description: input.description,
  variables: input.variables.map((variable) => ({ ...variable })),
});

export function createHttpEnvironmentGateway(http: HttpClient): EnvironmentGateway {
  const root = (projectId: string) => `/projects/${projectId}/environments`;
  return {
    list: async (projectId, signal) =>
      (
        await http.read(root(projectId), z.object({ items: z.array(environmentSchema) }), {
          signal,
        })
      ).data.items,
    create: async (projectId, input) =>
      (
        await http.read(root(projectId), environmentSchema, {
          method: 'POST',
          body: bodyOf(input),
        })
      ).data,
    update: async (projectId, environment, input) => {
      await http.send(`${root(projectId)}/${environment.id}`, {
        method: 'PUT',
        headers: ifMatch(environment.etag),
        body: bodyOf(input),
      });
    },
    remove: async (projectId, environment) => {
      await http.send(`${root(projectId)}/${environment.id}`, {
        method: 'DELETE',
        headers: ifMatch(environment.etag),
      });
    },
    reveal: async (projectId, environmentId, key) =>
      (
        await http.read(
          `${root(projectId)}/${environmentId}/variables/${encodeURIComponent(key)}`,
          z.object({ value: z.string() }),
        )
      ).data.value,
  };
}
