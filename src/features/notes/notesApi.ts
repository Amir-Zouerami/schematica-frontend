import { queryOptions } from '@tanstack/react-query';
import { z } from 'zod';

import { apiRequest, requestValidated } from '@/shared/api/apiClient';

const noteSchema = z.object({
  id: z.string(),
  author: z.object({ userId: z.string(), displayName: z.string() }),
  body: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  resolved: z.boolean(),
});
export type Note = z.infer<typeof noteSchema>;

export interface NoteTarget {
  method: string;
  path: string;
}

const comments = (projectId: string) => `/projects/${projectId}/comments`;

export const notesQuery = (projectId: string, { method, path }: NoteTarget) =>
  queryOptions({
    queryKey: ['notes', projectId, method, path] as const,
    queryFn: async ({ signal }) => {
      const { data } = await requestValidated(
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
  });

export async function addNote(projectId: string, { method, path }: NoteTarget, body: string) {
  await requestValidated(comments(projectId), noteSchema, {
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
}

export async function editNote(projectId: string, noteId: string, body: string) {
  await requestValidated(`${comments(projectId)}/${noteId}`, noteSchema, {
    method: 'PATCH',
    body: { body },
  });
}

export async function deleteNote(projectId: string, noteId: string) {
  await apiRequest(`${comments(projectId)}/${noteId}`, { method: 'DELETE' });
}
