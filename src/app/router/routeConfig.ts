export const routePaths = {
  dashboard: '/',
  login: '/login',
  admin: '/admin',
  projectDocs: '/projects/:projectId/docs',
  projectEditor: '/projects/:projectId/editor',
  projectImports: '/projects/:projectId/imports',
  projectExports: '/projects/:projectId/exports',
  projectSettings: '/projects/:projectId/settings',
} as const;

export interface ProjectRouteParams {
  projectId: string;
}

export function projectRoute(
  projectId: string,
  surface: 'docs' | 'editor' | 'imports' | 'exports' | 'settings',
) {
  return `/projects/${projectId}/${surface}`;
}
