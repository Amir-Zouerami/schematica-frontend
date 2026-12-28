import { queryOptions } from '@tanstack/react-query';

import type { NamespaceGateway } from '@/entities/namespace/namespaceGateway';

import { queryKeys } from '@/shared/api/queryKeys';

export const namespacesQuery = (namespaces: NamespaceGateway) =>
  queryOptions({
    queryKey: queryKeys.namespaces.list(),
    queryFn: ({ signal }) => namespaces.list(signal),
  });

export const namespaceAccessQuery = (namespaces: NamespaceGateway) =>
  queryOptions({
    queryKey: queryKeys.namespaces.withAccess(),
    queryFn: ({ signal }) => namespaces.listWithAccess(signal),
  });
