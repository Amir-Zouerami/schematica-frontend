import { z } from 'zod';

import type { Session, User } from '@/entities/auth/authGateway';

export const systemRoleSchema = z.enum(['admin', 'member', 'guest']);

export const userSchema: z.ZodType<User> = z.object({
  id: z.string(),
  email: z.string(),
  displayName: z.string(),
  status: z.enum(['active', 'disabled']),
  systemRole: systemRoleSchema,
  createdAt: z.string(),
  updatedAt: z.string(),
  lastLoginAt: z.string().nullable(),
  emailVerified: z.boolean(),
});

export const sessionSchema: z.ZodType<Session> = z.object({
  accessToken: z.string(),
  expiresAt: z.string(),
  user: userSchema,
});
