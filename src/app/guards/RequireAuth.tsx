import { useQuery } from '@tanstack/react-query';
import { Navigate, Outlet, useLocation } from 'react-router-dom';

import { useSessionStore } from '@/entities/session/sessionStore';
import { getCurrentUser } from '@/features/auth/api/authApi';
import { PageLoading } from '@/widgets/app-shell/PageLoading';

/**
 * Keeps signed-out visitors on the login page. The profile is re-read from the server so a disabled or
 * renamed account is noticed; a rejected token signs the user out through the API client hook.
 */
export function RequireAuth() {
  const token = useSessionStore((state) => state.token);
  const updateUser = useSessionStore((state) => state.updateUser);
  const location = useLocation();

  const profile = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: async ({ signal }) => {
      const user = await getCurrentUser(signal);
      updateUser(user);
      return user;
    },
    enabled: token !== null,
  });

  if (token === null) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (profile.isPending) return <PageLoading />;
  return <Outlet />;
}
