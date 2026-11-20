import { z } from 'zod';

import { apiRequest, requestValidated } from '@/shared/api/apiClient';
import { userSchema } from '@/features/auth/api/authSchemas';

const userListSchema = z.object({ items: z.array(userSchema) });

const integritySchema = z.object({
  checkedAt: z.string(),
  provider: z.enum(['sqlite', 'postgresql']),
  location: z.string(),
  schemaVersion: z.number(),
  valid: z.boolean(),
  recordCount: z.number(),
  issueCount: z.number(),
  collections: z.array(
    z.object({
      name: z.string(),
      itemCount: z.number(),
      sizeBytes: z.number(),
      valid: z.boolean(),
    }),
  ),
  issues: z.array(
    z.object({ code: z.string(), message: z.string(), collectionName: z.string().nullable() }),
  ),
});
export type IntegrityReport = z.infer<typeof integritySchema>;

const backupSchema = z.object({
  id: z.string(),
  createdAt: z.string(),
  sizeBytes: z.number(),
});
const backupListSchema = z.object({ backups: z.array(backupSchema) });

export const adminKeys = {
  users: ['admin', 'users'] as const,
  integrity: ['admin', 'integrity'] as const,
  backups: ['admin', 'backups'] as const,
};

export async function listUsers(signal?: AbortSignal) {
  return (await requestValidated('/admin/users', userListSchema, { signal })).data.items;
}

export async function updateUser(
  userId: string,
  change: { status?: 'active' | 'disabled'; systemRole?: 'admin' | 'member' },
) {
  return (
    await requestValidated(`/admin/users/${userId}`, userSchema, {
      method: 'PATCH',
      body: { ...change },
    })
  ).data;
}

export async function getIntegrity(signal?: AbortSignal) {
  return (await requestValidated('/admin/state/integrity', integritySchema, { signal })).data;
}

export async function listBackups(signal?: AbortSignal) {
  return (await requestValidated('/admin/state/backups', backupListSchema, { signal })).data
    .backups;
}

export async function createBackup() {
  return (await requestValidated('/admin/state/backups', backupSchema, { method: 'POST' })).data;
}

export async function pruneSessions(): Promise<void> {
  await apiRequest('/admin/maintenance/prune-sessions', { method: 'POST' });
}
