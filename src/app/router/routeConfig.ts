export const routePaths = {
  dashboard: '/',
  login: '/login',
  admin: '/admin',
  projectRequests: '/projects/:projectId',
  projectDocs: '/projects/:projectId/docs',
  projectEditor: '/projects/:projectId/editor',
  projectImports: '/projects/:projectId/imports',
  projectExports: '/projects/:projectId/exports',
  projectSettings: '/projects/:projectId/settings',
} as const;

export interface ProjectRouteParams {
  projectId: string;
}

/** The requests screen of a project, or one of its other surfaces. */
export function projectRoute(
  projectId: string,
  surface?: 'docs' | 'editor' | 'imports' | 'exports' | 'settings',
) {
  return surface === undefined ? `/projects/${projectId}` : `/projects/${projectId}/${surface}`;
}
