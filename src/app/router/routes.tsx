import { lazy, type ReactNode, Suspense } from 'react';
import { createBrowserRouter } from 'react-router-dom';

import { RequireAuth } from '@/app/guards/RequireAuth';
import { routePaths } from '@/app/router/routeConfig';
import { AppShell } from '@/widgets/app-shell/AppShell';
import { PageLoading } from '@/widgets/app-shell/PageLoading';
import { ProjectLayout } from '@/widgets/project-layout/ProjectLayout';

const LoginPage = lazy(() => import('@/pages/login/LoginPage'));
const UniversePage = lazy(() => import('@/pages/universe/UniversePage'));
const RequestsPage = lazy(() => import('@/pages/requests/RequestsPage'));
const ProjectDocsPage = lazy(() => import('@/pages/project-docs/ProjectDocsPage'));
const ProjectEditorPage = lazy(() => import('@/pages/project-editor/ProjectEditorPage'));
const ProjectImportsPage = lazy(() => import('@/pages/project-imports/ProjectImportsPage'));
const ProjectExportsPage = lazy(() => import('@/pages/project-exports/ProjectExportsPage'));
const ProjectSettingsPage = lazy(() => import('@/pages/project-settings/ProjectSettingsPage'));
const AdminPage = lazy(() => import('@/pages/admin/AdminPage'));
const NotFoundPage = lazy(() => import('@/pages/not-found/NotFoundPage'));

function withSuspense(element: ReactNode) {
  return <Suspense fallback={<PageLoading />}>{element}</Suspense>;
}

export const appRouter = createBrowserRouter([
  {
    path: routePaths.login,
    element: withSuspense(<LoginPage />),
  },
  {
    element: <RequireAuth />,
    children: [
      { path: routePaths.dashboard, element: withSuspense(<UniversePage />) },
      { path: routePaths.projectRequests, element: withSuspense(<RequestsPage />) },
      {
        element: <AppShell />,
        children: [
          {
            path: '/projects/:projectId',
            element: <ProjectLayout />,
            children: [
              { path: 'docs', element: withSuspense(<ProjectDocsPage />) },
              { path: 'editor', element: withSuspense(<ProjectEditorPage />) },
              { path: 'imports', element: withSuspense(<ProjectImportsPage />) },
              { path: 'exports', element: withSuspense(<ProjectExportsPage />) },
              { path: 'settings', element: withSuspense(<ProjectSettingsPage />) },
            ],
          },
          { path: routePaths.admin, element: withSuspense(<AdminPage />) },
        ],
      },
    ],
  },
  {
    path: '*',
    element: withSuspense(<NotFoundPage />),
  },
]);
