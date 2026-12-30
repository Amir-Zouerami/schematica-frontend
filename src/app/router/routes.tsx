import { lazy, type ReactNode, Suspense } from 'react';
import { createBrowserRouter, Link, Navigate, type RouteObject } from 'react-router-dom';

import { RequireAuth } from '@/app/guards/RequireAuth';
import { routePaths } from '@/app/router/routeConfig';
import { RouteError } from '@/app/router/RouteError';

const LoginPage = lazy(() => import('@/pages/login/LoginPage'));
const AuthCallbackPage = lazy(() => import('@/pages/login/AuthCallbackPage'));
const UniversePage = lazy(() => import('@/pages/universe/UniversePage'));
const WorkspacePage = lazy(() => import('@/pages/workspace/WorkspacePage'));
const VerifyEmailPage = lazy(() => import('@/pages/login/VerifyEmailPage'));
const AdminPage = lazy(() => import('@/pages/admin/AdminPage'));

const page = (element: ReactNode) => (
  <Suspense fallback={<p className="empty pt-40">Loading…</p>}>{element}</Suspense>
);

const screens: RouteObject[] = [
  { path: routePaths.login, element: page(<LoginPage />) },
  { path: routePaths.authCallback, element: page(<AuthCallbackPage />) },
  { path: routePaths.verifyEmail, element: page(<VerifyEmailPage />) },
  {
    element: <RequireAuth />,
    children: [
      { path: routePaths.universe, element: page(<UniversePage />) },
      { path: routePaths.admin, element: page(<AdminPage />) },
      { path: routePaths.project, element: page(<WorkspacePage />) },
      // Addresses of earlier screens still lead to the project.
      { path: `${routePaths.project}/*`, element: <Navigate to=".." relative="path" replace /> },
    ],
  },
  {
    path: '*',
    element: (
      <div className="empty pt-40">
        <p>There is nothing at this address.</p>
        <Link className="link-button" to="/">
          Go to your projects
        </Link>
      </div>
    ),
  },
];

export const appRouter = createBrowserRouter([{ errorElement: <RouteError />, children: screens }]);
