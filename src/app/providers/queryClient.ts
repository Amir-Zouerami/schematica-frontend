import { QueryCache, QueryClient } from '@tanstack/react-query';

import { ApiError } from '@/shared/api/errors';

const queryCache = new QueryCache({
  onError: (error) => {
    if (error instanceof ApiError) {
      console.error('Schematica API query failed', {
        status: error.status,
        requestId: error.requestId,
        code: error.code,
      });
      return;
    }

    console.error('Schematica query failed', error);
  },
});

export const queryClient = new QueryClient({
  queryCache,
  defaultOptions: {
    queries: {
      gcTime: 1000 * 60 * 15,
      staleTime: 1000 * 30,
      refetchOnWindowFocus: false,
      retry: (failureCount, error) => {
        if (error instanceof ApiError && error.status >= 400 && error.status < 500) {
          return false;
        }

        return failureCount < 2;
      },
    },
    mutations: {
      retry: false,
    },
  },
});
