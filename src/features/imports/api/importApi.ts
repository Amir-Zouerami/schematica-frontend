import { requestValidated } from '@/shared/api/apiClient';
import {
  applyImportResultSchema,
  importHistorySchema,
  importPreviewSchema,
  type ImportFormat,
} from '@/features/imports/api/importSchemas';
import { mutateWithEtag } from '@/shared/api/etagClient';

export const importKeys = {
  history: (projectId: string) => ['imports', projectId, 'history'] as const,
};

export async function previewImport(
  projectId: string,
  sourceFormat: ImportFormat,
  content: string,
) {
  return (
    await requestValidated(`/projects/${projectId}/imports/preview`, importPreviewSchema, {
      method: 'POST',
      body: { sourceFormat, content },
    })
  ).data;
}

export type ApplyMode = 'replace' | 'merge';

export async function applyImport(
  projectId: string,
  importJobId: string,
  options: { etag: string; mode: ApplyMode; deleteMissing: boolean },
) {
  return (
    await mutateWithEtag(
      `/projects/${projectId}/imports/${importJobId}/apply`,
      applyImportResultSchema,
      {
        method: 'POST',
        etag: options.etag,
        body: { mode: options.mode, deleteMissing: options.deleteMissing },
      },
    )
  ).data;
}

export async function listImports(projectId: string, signal?: AbortSignal) {
  return (await requestValidated(`/projects/${projectId}/imports`, importHistorySchema, { signal }))
    .data;
}
