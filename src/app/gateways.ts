import { createGateways } from '@/app/createGateways';
import { queryClient } from '@/app/providers/queryClient';
import { useSessionStore } from '@/entities/session/sessionStore';
import { createFetchHttpClient } from '@/shared/api/fetchHttpClient';
import { appEnv } from '@/shared/config/env';

const http = createFetchHttpClient({
  baseUrl: appEnv.apiBaseUrl,
  getToken: () => useSessionStore.getState().token,
  onUnauthorized: () => {
    useSessionStore.getState().signOut();
    queryClient.clear();
  },
});

export const gateways = createGateways(http, appEnv.apiBaseUrl);
