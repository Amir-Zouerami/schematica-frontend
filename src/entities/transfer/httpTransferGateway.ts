import { z } from 'zod';

import {
  type ExportArtifact,
  type ExportRecord,
  importFormats,
  type ImportOutcome,
  type ImportPreview,
  type ImportRecord,
  type TransferGateway,
} from '@/entities/transfer/transferGateway';
import { type HttpClient, ifMatch } from '@/shared/api/httpClient';

const finding = z.object({
  severity: z.enum(['error', 'warning', 'info']),
  category: z.enum(['structure', 'spec', 'style']),
  code: z.string(),
  message: z.string(),
  path: z.string(),
});
const counts = z.object({
  added: z.number(),
  changed: z.number(),
  removed: z.number(),
  unchanged: z.number(),
});
const summary = z.object({ title: z.string(), version: z.string(), operationCount: z.number() });

const previewSchema: z.ZodType<ImportPreview> = z.object({
  importJobId: z.string(),
  summary,
  warnings: z.array(finding),
  environments: z.array(
    z.object({ name: z.string(), variableCount: z.number(), secretCount: z.number() }),
  ),
  diff: z.object({
    summary: z.object({
      hasCurrentDocument: z.boolean(),
      applyPreconditionEtag: z.string(),
      pathChanges: counts,
      operationChanges: counts,
      schemaChanges: counts,
    }),
  }),
});

const outcomeSchema: z.ZodType<ImportOutcome> = z.object({
  environments: z.object({
    created: z.array(z.string()),
    skipped: z.array(z.object({ name: z.string(), reason: z.string() })),
  }),
});

const importSchema: z.ZodType<ImportRecord> = z.object({
  id: z.string(),
  sourceFormat: z.enum(importFormats),
  status: z.enum(['previewed', 'applied']),
  summary,
  warningCount: z.number(),
  createdAt: z.string(),
});

const artifactSchema: z.ZodType<ExportArtifact> = z.object({
  fileName: z.string(),
  contentType: z.string(),
  content: z.string(),
  warnings: z.array(z.object({ code: z.string(), message: z.string() })),
});

const exportSchema: z.ZodType<ExportRecord> = z.object({
  id: z.string(),
  format: z.string(),
  fileName: z.string(),
  warningCount: z.number(),
  operationCount: z.number(),
  sourceDocumentRevision: z.number(),
  createdAt: z.string(),
});

export function createHttpTransferGateway(http: HttpClient): TransferGateway {
  const imports = (projectId: string) => `/projects/${projectId}/imports`;
  const exportsOf = (projectId: string) => `/projects/${projectId}/exports`;
  return {
    preview: async (projectId, sourceFormat, content) =>
      (
        await http.read(`${imports(projectId)}/preview`, previewSchema, {
          method: 'POST',
          body: { sourceFormat, content },
        })
      ).data,
    apply: async (projectId, importJobId, etag, mode) =>
      (
        await http.read(`${imports(projectId)}/${importJobId}/apply`, outcomeSchema, {
          method: 'POST',
          headers: ifMatch(etag),
          body: { mode, deleteMissing: false },
        })
      ).data,
    imports: async (projectId, signal) =>
      (
        await http.read(imports(projectId), z.object({ imports: z.array(importSchema) }), {
          signal,
        })
      ).data.imports,
    export: async (projectId, options) =>
      (
        await http.read(exportsOf(projectId), artifactSchema, {
          method: 'POST',
          body: { ...options },
        })
      ).data,
    exported: async (projectId, exportId) =>
      (await http.read(`${exportsOf(projectId)}/${exportId}`, artifactSchema)).data,
    exports: async (projectId, signal) =>
      (
        await http.read(exportsOf(projectId), z.object({ exports: z.array(exportSchema) }), {
          signal,
        })
      ).data.exports,
  };
}
