import { z } from 'zod';

import { findingSchema } from '@/features/imports/api/importSchemas';
import { lintPolicySchema } from '@/features/projects/api/projectSchemas';
import { requestValidated } from '@/shared/api/apiClient';
import { mutateWithEtag } from '@/shared/api/etagClient';

const activeDocumentSchema = z.object({
  revision: z.number(),
  etag: z.string(),
  title: z.string(),
  version: z.string(),
  pathCount: z.number(),
  updatedAt: z.string(),
});
export type ActiveDocument = z.infer<typeof activeDocumentSchema>;

const infoSchema = z.object({
  revision: z.number(),
  etag: z.string(),
  info: z.object({
    title: z.string(),
    version: z.string(),
    description: z.string().nullish(),
  }),
});

const validationSchema = z.object({
  revision: z.number(),
  validatedAt: z.string(),
  report: z.object({
    valid: z.boolean(),
    lintPolicy: lintPolicySchema,
    issueCounts: z.object({
      structuralErrors: z.number(),
      structuralWarnings: z.number(),
      lintWarnings: z.number(),
      lintBlocking: z.number(),
    }),
    issues: z.object({
      structural: z.array(findingSchema),
      lintWarnings: z.array(findingSchema),
      lintBlocking: z.array(findingSchema),
    }),
  }),
});
export type ValidationReport = z.infer<typeof validationSchema>;

const writeResultSchema = z.object({ revision: z.number(), etag: z.string() });

const revisionsSchema = z.object({
  revisions: z.array(
    z.object({
      revision: z.number(),
      title: z.string(),
      version: z.string(),
      operationCount: z.number(),
      createdAt: z.string(),
    }),
  ),
});

export const editorKeys = {
  document: (projectId: string) => ['editor', projectId, 'document'] as const,
  validation: (projectId: string) => ['editor', projectId, 'validation'] as const,
  metadata: (projectId: string) => ['editor', projectId, 'metadata'] as const,
  revisions: (projectId: string) => ['editor', projectId, 'revisions'] as const,
};

export async function getActiveDocument(projectId: string, signal?: AbortSignal) {
  return (
    await requestValidated(`/projects/${projectId}/api-document`, activeDocumentSchema, { signal })
  ).data;
}

export async function getValidation(projectId: string, signal?: AbortSignal) {
  return (
    await requestValidated(`/projects/${projectId}/api-document/validation`, validationSchema, {
      signal,
    })
  ).data;
}

export async function getInfo(projectId: string, signal?: AbortSignal) {
  return (
    await requestValidated(`/projects/${projectId}/api-document/metadata`, infoSchema, { signal })
  ).data;
}

export interface InfoInput {
  title: string;
  version: string;
  description: string;
}

export async function updateInfo(projectId: string, etag: string, input: InfoInput) {
  const description = input.description.trim();
  return (
    await mutateWithEtag(`/projects/${projectId}/api-document/metadata/info`, writeResultSchema, {
      method: 'PUT',
      etag,
      body: {
        title: input.title.trim(),
        version: input.version.trim(),
        description: description.length > 0 ? description : null,
      },
    })
  ).data;
}

export interface OperationInput {
  summary: string;
  description: string;
  tags: readonly string[];
  deprecated: boolean;
}

export async function updateOperation(
  projectId: string,
  etag: string,
  method: string,
  path: string,
  input: OperationInput,
) {
  const summary = input.summary.trim();
  const description = input.description.trim();
  return (
    await mutateWithEtag(
      `/projects/${projectId}/api-document/operations/${method}`,
      writeResultSchema,
      {
        method: 'PUT',
        etag,
        query: { path },
        body: {
          summary: summary.length > 0 ? summary : null,
          description: description.length > 0 ? description : null,
          tags: [...input.tags],
          deprecated: input.deprecated,
        },
      },
    )
  ).data;
}

export async function listRevisions(projectId: string, signal?: AbortSignal) {
  return (
    await requestValidated(`/projects/${projectId}/api-document/revisions`, revisionsSchema, {
      signal,
    })
  ).data.revisions;
}

export async function restoreRevision(projectId: string, etag: string, revision: number) {
  return (
    await mutateWithEtag(
      `/projects/${projectId}/api-document/revisions/${revision}/restore`,
      z.unknown(),
      {
        method: 'POST',
        etag,
      },
    )
  ).data;
}
