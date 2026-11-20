import { apiRequest, requestValidated } from '@/shared/api/apiClient';
import {
  dashboardSummarySchema,
  projectListSchema,
  projectSchema,
  type LintPolicy,
} from '@/features/projects/api/projectSchemas';

export interface ProjectInput {
  name: string;
  description: string;
  lintPolicy: LintPolicy;
}

export const projectKeys = {
  all: ['projects'] as const,
  list: (page: number) => ['projects', 'list', page] as const,
  detail: (projectId: string) => ['projects', 'detail', projectId] as const,
  dashboard: ['dashboard'] as const,
};

export async function listProjects(page: number, signal?: AbortSignal) {
  return (
    await requestValidated('/projects', projectListSchema, {
      query: { page, pageSize: 12 },
      signal,
    })
  ).data;
}

export async function getProject(projectId: string, signal?: AbortSignal) {
  return (await requestValidated(`/projects/${projectId}`, projectSchema, { signal })).data;
}

export async function getDashboard(signal?: AbortSignal) {
  return (await requestValidated('/dashboard/summary', dashboardSummarySchema, { signal })).data;
}

export async function createProject(input: ProjectInput) {
  const description = input.description.trim();
  return (
    await requestValidated('/projects', projectSchema, {
      method: 'POST',
      body: {
        name: input.name.trim(),
        ...(description.length > 0 ? { description } : {}),
        validation: { lintPolicy: input.lintPolicy },
      },
    })
  ).data;
}

export async function updateProject(projectId: string, input: ProjectInput) {
  return (
    await requestValidated(`/projects/${projectId}`, projectSchema, {
      method: 'PATCH',
      body: {
        name: input.name.trim(),
        description: input.description.trim(),
        validation: { lintPolicy: input.lintPolicy },
      },
    })
  ).data;
}

export async function deleteProject(projectId: string): Promise<void> {
  await apiRequest(`/projects/${projectId}`, { method: 'DELETE' });
}
