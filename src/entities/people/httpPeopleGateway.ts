import { z } from 'zod';

import type { PeopleGateway, Person } from '@/entities/people/peopleGateway';
import type { HttpClient } from '@/shared/api/httpClient';

import { teamSchema } from '@/entities/people/teamSchema';

const personSchema: z.ZodType<Person> = z.object({
  id: z.string(),
  displayName: z.string(),
  email: z.string().nullable(),
  active: z.boolean(),
  hasPicture: z.boolean(),
});

export function createHttpPeopleGateway(http: HttpClient): PeopleGateway {
  return {
    directory: async (signal) =>
      (await http.read('/users', z.object({ items: z.array(personSchema) }), { signal })).data
        .items,
    picture: (userId, signal) => http.download(`/users/${userId}/picture`, signal),
    teams: async (signal) =>
      (await http.read('/teams', z.object({ items: z.array(teamSchema) }), { signal })).data.items,
  };
}
