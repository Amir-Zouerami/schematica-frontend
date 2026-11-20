import { requestValidated } from '@/shared/api/apiClient';
import { docsOverviewSchema, operationDetailSchema } from '@/features/docs/api/docsSchemas';

export const docsKeys = {
  overview: (projectId: string) => ['docs', projectId, 'overview'] as const,
  operation: (projectId: string, method: string, path: string) =>
    ['docs', projectId, 'operation', method, path] as const,
};

export async function getDocsOverview(projectId: string, signal?: AbortSignal) {
  return (await requestValidated(`/projects/${projectId}/docs`, docsOverviewSchema, { signal }))
    .data;
}

export async function getOperationDetail(
  projectId: string,
  method: string,
  path: string,
  signal?: AbortSignal,
) {
  return (
    await requestValidated(
      `/projects/${projectId}/docs/operations/${method}`,
      operationDetailSchema,
      {
        query: { path },
        signal,
      },
    )
  ).data;
}
