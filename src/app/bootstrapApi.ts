import { queryClient } from '@/app/providers/queryClient';
import { useSessionStore } from '@/entities/session/sessionStore';
import { configureApiClient } from '@/shared/api/apiClient';

/** Connects the API client to the session once, before anything renders. */
export function bootstrapApi() {
  configureApiClient({
    getToken: () => useSessionStore.getState().token,
    onUnauthorized: () => {
      useSessionStore.getState().signOut();
      queryClient.clear();
    },
  });
}
