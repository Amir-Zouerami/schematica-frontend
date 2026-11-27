import type { ComponentKind, ComponentRef } from '@/features/docs/model/schema';

import {
  componentDetailSchema,
  docsOverviewSchema,
  operationDetailSchema,
} from '@/features/docs/api/docsSchemas';
import { requestValidated } from '@/shared/api/apiClient';

export const docsKeys = {
  overview: (projectId: string) => ['docs', projectId, 'overview'] as const,
  operation: (projectId: string, method: string, path: string) =>
    ['docs', projectId, 'operation', method, path] as const,
  component: (projectId: string, { kind, name }: ComponentRef) =>
    ['docs', projectId, 'component', kind, name] as const,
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

/** How the API spells each component section in its URLs. */
const componentSegments: Readonly<Record<ComponentKind, string>> = {
  schemas: 'schemas',
  requestBodies: 'request-bodies',
  responses: 'responses',
};

export async function getComponent(projectId: string, ref: ComponentRef, signal?: AbortSignal) {
  return (
    await requestValidated(
      `/projects/${projectId}/docs/components/${componentSegments[ref.kind]}/detail`,
      componentDetailSchema,
      { query: { name: ref.name }, signal },
    )
  ).data.rawComponent;
}
