import { z } from 'zod';

import { requestValidated } from '@/shared/api/apiClient';

export const exportFormats = [
  'openapi-json',
  'openapi-yaml',
  'postman-collection',
  'insomnia-collection',
] as const;
export const exportFormatSchema = z.enum(exportFormats);
export type ExportFormat = z.infer<typeof exportFormatSchema>;

export const exportFormatLabels: Readonly<Record<ExportFormat, string>> = {
  'openapi-json': 'OpenAPI (JSON)',
  'openapi-yaml': 'OpenAPI (YAML)',
  'postman-collection': 'Postman collection',
  'insomnia-collection': 'Insomnia collection',
};

const warningSchema = z.object({
  code: z.string(),
  message: z.string(),
  path: z.string().optional(),
});

const artifactSchema = z.object({
  fileName: z.string(),
  contentType: z.string(),
  content: z.string(),
  warnings: z.array(warningSchema),
});
export type ExportArtifact = z.infer<typeof artifactSchema>;

const historySchema = z.object({
  exports: z.array(
    z.object({
      id: z.string(),
      format: z.string(),
      fileName: z.string(),
      contentType: z.string(),
      warningCount: z.number(),
      operationCount: z.number(),
      sourceDocumentRevision: z.number(),
      createdAt: z.string(),
    }),
  ),
});

export const exportKeys = {
  history: (projectId: string) => ['exports', projectId, 'history'] as const,
};

export interface ExportOptions {
  format: ExportFormat;
  includeResponseExamples: boolean;
  includeSchemas: boolean;
}

export async function createExport(projectId: string, options: ExportOptions) {
  return (
    await requestValidated(`/projects/${projectId}/exports`, artifactSchema, {
      method: 'POST',
      body: { ...options },
    })
  ).data;
}

export async function getExport(projectId: string, exportJobId: string) {
  return (await requestValidated(`/projects/${projectId}/exports/${exportJobId}`, artifactSchema))
    .data;
}

export async function listExports(projectId: string, signal?: AbortSignal) {
  return (await requestValidated(`/projects/${projectId}/exports`, historySchema, { signal })).data;
}
