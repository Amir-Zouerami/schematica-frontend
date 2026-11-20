import { z } from 'zod';

export const importFormats = [
  'openapi-yaml',
  'openapi-json',
  'curl',
  'postman-collection',
  'insomnia-collection',
] as const;
export const importFormatSchema = z.enum(importFormats);
export type ImportFormat = z.infer<typeof importFormatSchema>;

export const importFormatLabels: Readonly<Record<ImportFormat, string>> = {
  'openapi-yaml': 'OpenAPI (YAML)',
  'openapi-json': 'OpenAPI (JSON)',
  curl: 'cURL command',
  'postman-collection': 'Postman collection',
  'insomnia-collection': 'Insomnia collection',
};

export const findingSchema = z.object({
  severity: z.enum(['error', 'warning', 'info']),
  category: z.enum(['structure', 'spec', 'style']),
  code: z.string(),
  message: z.string(),
  path: z.string(),
});
export type Finding = z.infer<typeof findingSchema>;

const changeCountsSchema = z.object({
  added: z.number(),
  changed: z.number(),
  removed: z.number(),
  unchanged: z.number(),
});
export type ChangeCounts = z.infer<typeof changeCountsSchema>;

const documentSummarySchema = z.object({
  title: z.string(),
  version: z.string(),
  openapiVersion: z.string(),
  pathCount: z.number(),
  operationCount: z.number(),
});

export const importPreviewSchema = z.object({
  importJobId: z.string(),
  projectId: z.string(),
  sourceFormat: importFormatSchema,
  summary: documentSummarySchema,
  warnings: z.array(findingSchema),
  diff: z.object({
    summary: z.object({
      hasCurrentDocument: z.boolean(),
      applyPreconditionEtag: z.string(),
      metadataChanged: z.boolean(),
      pathChanges: changeCountsSchema,
      operationChanges: changeCountsSchema,
      schemaChanges: changeCountsSchema,
    }),
  }),
});
export type ImportPreview = z.infer<typeof importPreviewSchema>;

export const applyImportResultSchema = z.object({
  revision: z.number(),
  etag: z.string(),
  summary: documentSummarySchema,
});

export const importHistorySchema = z.object({
  imports: z.array(
    z.object({
      id: z.string(),
      sourceFormat: importFormatSchema,
      status: z.enum(['previewed', 'applied']),
      summary: documentSummarySchema,
      warningCount: z.number(),
      createdAt: z.string(),
      appliedAt: z.string().nullable(),
    }),
  ),
});
export type ImportHistory = z.infer<typeof importHistorySchema>;
