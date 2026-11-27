import { queryOptions } from '@tanstack/react-query';

import type { AdminGateway } from '@/entities/administration/adminGateway';

export const adminUsersQuery = (admin: AdminGateway) =>
  queryOptions({
    queryKey: ['admin', 'users'] as const,
    queryFn: ({ signal }) => admin.users(signal),
  });
