import { queryOptions } from '@tanstack/react-query';

import type { AdminGateway } from '@/entities/administration/adminGateway';

import { queryKeys } from '@/shared/api/queryKeys';

export const adminUsersQuery = (admin: AdminGateway) =>
  queryOptions({
    queryKey: queryKeys.admin.users(),
    queryFn: ({ signal }) => admin.users(signal),
  });
