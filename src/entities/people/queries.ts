import { queryOptions } from '@tanstack/react-query';

import type { PeopleGateway } from '@/entities/people/peopleGateway';

import { queryKeys } from '@/shared/api/queryKeys';

export const directoryQuery = (people: PeopleGateway) =>
  queryOptions({
    queryKey: queryKeys.people(),
    queryFn: ({ signal }) => people.directory(signal),
  });

export const teamsQuery = (people: PeopleGateway) =>
  queryOptions({
    queryKey: queryKeys.teams(),
    queryFn: ({ signal }) => people.teams(signal),
  });
