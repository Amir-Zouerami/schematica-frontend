import { z } from 'zod';

import type {
  DocumentGateway,
  Finding,
  OperationLocation,
  Revision,
  ValidationReport,
} from '@/entities/document/documentGateway';

import { isApiError } from '@/shared/api/errors';
import { type HttpClient, ifMatch } from '@/shared/api/httpClient';
import { jsonObjectSchema } from '@/shared/api/jsonSchemas';

const currentSchema = z.object({
  revision: z.number(),
  etag: z.string(),
  rawDocument: jsonObjectSchema,
});

const revisionSchema: z.ZodType<Revision> = z.object({
  revision: z.number(),
  title: z.string(),
  version: z.string(),
  operationCount: z.number(),
  createdAt: z.string(),
});

const findingSchema: z.ZodType<Finding> = z.object({
  severity: z.enum(['error', 'warning', 'info']),
  category: z.enum(['structure', 'spec', 'style']),
  code: z.string(),
  message: z.string(),
  path: z.string(),
});

const validationSchema: z.ZodType<ValidationReport> = z.object({
  revision: z.number(),
  report: z.object({
    valid: z.boolean(),
    lintPolicy: z.enum(['off', 'warn', 'strict']),
    issues: z.object({
      structural: z.array(findingSchema),
      lintWarnings: z.array(findingSchema),
      lintBlocking: z.array(findingSchema),
    }),
  }),
});

export function createHttpDocumentGateway(http: HttpClient): DocumentGateway {
  const root = (projectId: string) => `/projects/${projectId}/api-document`;
  const operations = (projectId: string) => `${root(projectId)}/operations`;
  const operation = (projectId: string, at: OperationLocation) =>
    `${operations(projectId)}/${at.method}`;
  const schemas = (projectId: string) => `${root(projectId)}/components/schemas`;

  return {
    async current(projectId, signal) {
      try {
        const { data } = await http.read(root(projectId), currentSchema, { signal });
        return { revision: data.revision, etag: data.etag, document: data.rawDocument };
      } catch (error) {
        if (isApiError(error) && error.status === 404) return null;
        throw error;
      }
    },
    revisions: async (projectId, signal) =>
      (
        await http.read(
          `${root(projectId)}/revisions`,
          z.object({ revisions: z.array(revisionSchema) }),
          { signal },
        )
      ).data.revisions,
    revision: async (projectId, revision) =>
      (
        await http.read(
          `${root(projectId)}/revisions/${revision}`,
          z.object({ document: jsonObjectSchema }),
        )
      ).data.document,
    restore: async (projectId, etag, revision) => {
      await http.send(`${root(projectId)}/revisions/${revision}/restore`, {
        method: 'POST',
        headers: ifMatch(etag),
      });
    },
    replace: async (projectId, etag, content) => {
      await http.send(root(projectId), {
        method: 'PUT',
        headers: ifMatch(etag),
        body: { sourceFormat: 'json', content },
      });
    },
    validation: async (projectId, signal) =>
      (await http.read(`${root(projectId)}/validation`, validationSchema, { signal })).data,
    createOperation: async (projectId, etag, at, rawOperation) => {
      await http.send(operations(projectId), {
        method: 'POST',
        headers: ifMatch(etag),
        body: { ...at, rawOperation },
      });
    },
    updateOperation: async (projectId, etag, from, to, rawOperation) => {
      const moved = from.method !== to.method || from.path !== to.path;
      await http.send(operation(projectId, from), {
        method: 'PUT',
        headers: ifMatch(etag),
        query: { path: from.path },
        body: {
          rawOperation,
          ...(moved ? { location: { method: to.method, path: to.path } } : {}),
        },
      });
    },
    deleteOperation: async (projectId, etag, at) => {
      await http.send(operation(projectId, at), {
        method: 'DELETE',
        headers: ifMatch(etag),
        query: { path: at.path },
      });
    },
    saveSchema: async (projectId, etag, name, schema) => {
      await http.send(schemas(projectId), {
        method: 'PUT',
        headers: ifMatch(etag),
        query: { name },
        body: { rawSchema: schema },
      });
    },
    deleteSchema: async (projectId, etag, name) => {
      await http.send(schemas(projectId), {
        method: 'DELETE',
        headers: ifMatch(etag),
        query: { name },
      });
    },
  };
}
