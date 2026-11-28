import { z } from 'zod';

import type { Team } from '@/entities/people/peopleGateway';

export const teamSchema: z.ZodType<Team> = z.object({
  id: z.string(),
  name: z.string(),
  memberIds: z.array(z.string()),
  etag: z.string(),
});
