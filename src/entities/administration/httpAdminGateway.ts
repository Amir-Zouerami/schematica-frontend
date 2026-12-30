import { z } from 'zod';

import type {
  AdminGateway,
  AuditEvent,
  Backup,
  BackupDetail,
  IntegrityReport,
  SignUpSettings,
} from '@/entities/administration/adminGateway';

import { userSchema } from '@/entities/auth/userSchema';
import { teamSchema } from '@/entities/people/teamSchema';
import { type HttpClient, ifMatch } from '@/shared/api/httpClient';
import { pageMetaSchema } from '@/shared/api/pageSchema';

const auditSchema: z.ZodType<AuditEvent> = z.object({
  id: z.string(),
  projectId: z.string().nullable(),
  action: z.string(),
  actor: z.object({ id: z.string().optional(), displayName: z.string().optional() }),
  subject: z.object({ type: z.string(), id: z.string().optional() }),
  summary: z.string(),
  metadata: z.record(z.string(), z.unknown()),
  occurredAt: z.string(),
});

const integritySchema: z.ZodType<IntegrityReport> = z.object({
  checkedAt: z.string(),
  valid: z.boolean(),
  provider: z.string(),
  recordCount: z.number(),
  schemaVersion: z.number(),
  issues: z.array(z.object({ code: z.string(), message: z.string() })),
});

const backupSchema: z.ZodType<Backup> = z.object({
  id: z.string(),
  createdAt: z.string(),
  sizeBytes: z.number(),
});

const backupDetailSchema: z.ZodType<BackupDetail> = z.object({
  summary: backupSchema,
  snapshot: z.record(z.string(), z.unknown()),
});

const signUpSettingsSchema: z.ZodType<SignUpSettings> = z.object({
  password: z.boolean(),
  external: z.boolean(),
});

export function createHttpAdminGateway(http: HttpClient): AdminGateway {
  return {
    signUpSettings: async (signal) =>
      (await http.read('/admin/sign-up-settings', signUpSettingsSchema, { signal })).data,
    updateSignUpSettings: async (changes) =>
      (
        await http.read('/admin/sign-up-settings', signUpSettingsSchema, {
          method: 'PATCH',
          body: { ...changes },
        })
      ).data,
    users: async (signal) =>
      (await http.read('/admin/users', z.object({ items: z.array(userSchema) }), { signal })).data
        .items,
    createUser: async (input) =>
      (await http.read('/admin/users', userSchema, { method: 'POST', body: { ...input } })).data,
    updateUser: async (userId, change) => {
      await http.send(`/admin/users/${userId}`, { method: 'PATCH', body: { ...change } });
    },
    resetPassword: async (userId, password) => {
      await http.send(`/admin/users/${userId}/password`, { method: 'PUT', body: { password } });
    },
    setPicture: async (userId, data) => {
      await http.send(`/admin/users/${userId}/picture`, { method: 'PUT', body: { data } });
    },
    createTeam: async (input) =>
      (await http.read('/admin/teams', teamSchema, { method: 'POST', body: { ...input } })).data,
    updateTeam: async (team, change) => {
      await http.send(`/admin/teams/${team.id}`, {
        method: 'PATCH',
        headers: ifMatch(team.etag),
        body: { ...change },
      });
    },
    deleteTeam: async (teamId) => {
      await http.send(`/admin/teams/${teamId}`, { method: 'DELETE' });
    },
    auditEvents: async (page, filter, signal) =>
      (
        await http.read(
          '/admin/audit-events',
          z.object({ items: z.array(auditSchema), meta: pageMetaSchema }),
          { query: { page, pageSize: 20, ...filter }, signal },
        )
      ).data,
    integrity: async (signal) =>
      (await http.read('/admin/state/integrity', integritySchema, { signal })).data,
    backups: async (signal) =>
      (
        await http.read('/admin/state/backups', z.object({ backups: z.array(backupSchema) }), {
          signal,
        })
      ).data.backups,
    readBackup: async (backupId, signal) =>
      (
        await http.read(`/admin/state/backups/${encodeURIComponent(backupId)}`, backupDetailSchema, {
          signal,
        })
      ).data,
    createBackup: async () => {
      await http.send('/admin/state/backups', { method: 'POST' });
    },
    deleteBackup: async (backupId) => {
      await http.send(`/admin/state/backups/${encodeURIComponent(backupId)}`, {
        method: 'DELETE',
      });
    },
    pruneSessions: async () => {
      await http.send('/admin/maintenance/prune-sessions', { method: 'POST' });
    },
  };
}
