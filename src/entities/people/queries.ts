import { queryOptions } from '@tanstack/react-query';

import type { PeopleGateway } from '@/entities/people/peopleGateway';

export const directoryQuery = (people: PeopleGateway) =>
  queryOptions({
    queryKey: ['people'] as const,
    queryFn: ({ signal }) => people.directory(signal),
  });

export const teamsQuery = (people: PeopleGateway) =>
  queryOptions({
    queryKey: ['teams'] as const,
    queryFn: ({ signal }) => people.teams(signal),
  });
