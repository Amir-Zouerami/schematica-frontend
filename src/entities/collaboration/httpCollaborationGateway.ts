import { z } from 'zod';

import type {
  Activity,
  Authorship,
  CollaborationGateway,
  Note,
} from '@/entities/collaboration/collaborationGateway';
import type { HttpClient } from '@/shared/api/httpClient';

import { pageMetaSchema } from '@/shared/api/pageSchema';

const noteSchema: z.ZodType<Note> = z.object({
  id: z.string(),
  author: z.object({ userId: z.string(), displayName: z.string() }),
  body: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

const activitySchema: z.ZodType<Activity> = z.object({
  id: z.string(),
  action: z.string(),
  actor: z.object({ displayName: z.string().nullish() }),
  summary: z.string(),
  metadata: z.record(z.string(), z.unknown()),
  occurredAt: z.string(),
});

const author = z.object({ displayName: z.string().nullable(), at: z.string() }).nullable();

const authorshipSchema: z.ZodType<Authorship> = z.object({ createdBy: author, updatedBy: author });

const resource = z.object({ path: z.string().nullable(), method: z.string().nullable() });

const lockSchema = z.object({
  id: z.string(),
  resource,
  owner: z.object({ userId: z.string(), displayName: z.string() }),
});

const notificationSchema = z.object({
  id: z.string(),
  projectId: z.string(),
  actor: z.object({ userId: z.string(), displayName: z.string() }),
  subject: z.object({ resource }),
  title: z.string(),
  body: z.string(),
  readAt: z.string().nullable(),
  createdAt: z.string(),
});

export function createHttpCollaborationGateway(http: HttpClient): CollaborationGateway {
  const comments = (projectId: string) => `/projects/${projectId}/comments`;
  const locks = (projectId: string) => `/projects/${projectId}/collaboration`;
  return {
    async notes(projectId, { method, path }, signal) {
      const { data } = await http.read(
        comments(projectId),
        z.object({ items: z.array(noteSchema) }),
        {
          query: {
            kind: 'api_operation',
            method: method.toUpperCase(),
            path,
            includeResolved: 'true',
          },
          signal,
        },
      );
      // Oldest first, like a conversation.
      return [...data.items].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    },
    addNote: async (projectId, { method, path }, body) => {
      await http.send(comments(projectId), {
        method: 'POST',
        body: {
          kind: 'api_operation',
          method: method.toUpperCase(),
          path,
          // Names the request in notifications. The server limits labels to 200 characters.
          label: `${method.toUpperCase()} ${path}`.slice(0, 200),
          body,
        },
      });
    },
    editNote: async (projectId, noteId, body) => {
      await http.send(`${comments(projectId)}/${noteId}`, { method: 'PATCH', body: { body } });
    },
    deleteNote: async (projectId, noteId) => {
      await http.send(`${comments(projectId)}/${noteId}`, { method: 'DELETE' });
    },
    activity: async (projectId, page, signal) =>
      (
        await http.read(
          `/projects/${projectId}/activity`,
          z.object({ items: z.array(activitySchema), meta: pageMetaSchema }),
          { query: { page, pageSize: 50 }, signal },
        )
      ).data,
    authorship: async (projectId, { method, path }, signal) =>
      (
        await http.read(`/projects/${projectId}/activity/authorship`, authorshipSchema, {
          query: { method, path },
          signal,
        })
      ).data,
    async locks(projectId, signal) {
      const { data } = await http.read(
        `${locks(projectId)}/state`,
        z.object({ locks: z.array(lockSchema) }),
        { signal },
      );
      return data.locks.map((lock) => ({
        id: lock.id,
        method: (lock.resource.method ?? '').toLowerCase(),
        path: lock.resource.path ?? '',
        ownerId: lock.owner.userId,
        ownerName: lock.owner.displayName,
      }));
    },
    acquireLock: async (projectId, { method, path }, clientId) =>
      (
        await http.read(`${locks(projectId)}/locks`, z.object({ id: z.string() }), {
          method: 'POST',
          body: {
            resource: { kind: 'api_operation', method: method.toUpperCase(), path },
            clientId,
          },
        })
      ).data.id,
    renewLock: async (projectId, lockId, clientId) => {
      await http.send(`${locks(projectId)}/locks/${lockId}/renew`, {
        method: 'PUT',
        body: { clientId },
      });
    },
    releaseLock: async (projectId, lockId) => {
      // Sent as the tab closes too, so others do not see a lock nobody holds.
      await http.send(`${locks(projectId)}/locks/${lockId}`, {
        method: 'DELETE',
        keepalive: true,
      });
    },
    async inbox(page, signal) {
      const { data } = await http.read(
        '/notifications',
        z.object({
          items: z.array(notificationSchema),
          meta: pageMetaSchema,
          unreadCount: z.number(),
        }),
        { query: { page, pageSize: 10 }, signal },
      );
      return {
        ...data,
        items: data.items.map(({ subject, ...notification }) => {
          const { method, path } = subject.resource;
          return {
            ...notification,
            target:
              method === null || path === null ? null : { method: method.toLowerCase(), path },
          };
        }),
      };
    },
    markRead: async (notificationId) => {
      await http.send(`/notifications/${notificationId}/read-state`, {
        method: 'PATCH',
        body: { read: true },
      });
    },
    markAllRead: async () => {
      await http.send('/notifications/read-all', { method: 'POST' });
    },
  };
}
