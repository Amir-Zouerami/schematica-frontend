import { useQuery } from '@tanstack/react-query';
import { Navigate, Outlet, useLocation } from 'react-router-dom';

import { useGateways } from '@/entities/gateways/gateways';
import { useSessionStore } from '@/entities/session/sessionStore';
import { queryKeys } from '@/shared/api/queryKeys';

/**
 * Keeps signed-out visitors on the login page. The profile is re-read from the server so a disabled or
 * renamed account is noticed; a rejected token signs the user out through the HTTP client.
 */
export function RequireAuth() {
  const { auth } = useGateways();
  const token = useSessionStore((state) => state.token);
  const updateUser = useSessionStore((state) => state.updateUser);
  const location = useLocation();

  const profile = useQuery({
    queryKey: queryKeys.me(),
    queryFn: async ({ signal }) => {
      const user = await auth.me(signal);
      updateUser(user);
      return user;
    },
    enabled: token !== null,
  });

  if (token === null) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }
  if (profile.isPending) return <p className="empty pt-40">Loading…</p>;
  return <Outlet />;
}
