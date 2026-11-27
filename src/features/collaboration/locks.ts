import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { z } from 'zod';

import { useSessionStore } from '@/entities/session/sessionStore';
import { apiRequest, requestValidated } from '@/shared/api/apiClient';
import { isApiError } from '@/shared/api/errors';

const lockSchema = z.object({
  id: z.string(),
  resource: z.object({ path: z.string().nullable(), method: z.string().nullable() }),
  owner: z.object({ userId: z.string(), displayName: z.string() }),
  clientId: z.string().nullable(),
});

const root = (projectId: string) => `/projects/${projectId}/collaboration`;
const keyOf = (method: string, path: string) => `${method.toLowerCase()} ${path}`;
const renewEvery = 45_000;

/** Which requests someone else is editing right now, by request key. */
export function useLocks(projectId: string): ReadonlyMap<string, string> {
  const userId = useSessionStore((state) => state.user?.id);
  const state = useQuery({
    queryKey: ['locks', projectId],
    queryFn: async ({ signal }) =>
      (
        await requestValidated(
          `${root(projectId)}/state`,
          z.object({ locks: z.array(lockSchema) }),
          { signal },
        )
      ).data.locks,
    refetchInterval: 10_000,
  });
  return new Map(
    (state.data ?? [])
      .filter((lock) => lock.owner.userId !== userId)
      .map((lock) => [
        keyOf(lock.resource.method ?? '', lock.resource.path ?? ''),
        lock.owner.displayName,
      ]),
  );
}

/**
 * Holds a lock on a request while its editor is open, so others see it is being edited. The lock is
 * a courtesy; `If-Match` is what protects the data, so a failure to lock never blocks editing.
 * Returns the message to show when someone else took the lock first.
 */
export function useEditLock(
  projectId: string,
  target: { method: string; path: string } | null,
): string | null {
  const [taken, setTaken] = useState<string | null>(null);
  const method = target?.method;
  const path = target?.path;

  useEffect(() => {
    if (method === undefined || path === undefined) return undefined;
    let lockId: string | null = null;
    let closed = false;
    const clientId = crypto.randomUUID();
    const release = () => {
      if (lockId === null) return;
      void apiRequest(`${root(projectId)}/locks/${lockId}`, { method: 'DELETE' }).catch(
        () => undefined,
      );
      lockId = null;
    };

    void requestValidated(`${root(projectId)}/locks`, lockSchema, {
      method: 'POST',
      body: {
        resource: { kind: 'api_operation', method: method.toUpperCase(), path },
        clientId,
      },
    }).then(
      ({ data }) => {
        lockId = data.id;
        if (closed) release();
      },
      (error: unknown) => {
        if (!closed && isApiError(error) && error.status === 409) {
          setTaken(
            'Someone else is editing this request. Saving will not overwrite their work without asking.',
          );
        }
      },
    );
    const renewal = window.setInterval(() => {
      if (lockId === null) return;
      void apiRequest(`${root(projectId)}/locks/${lockId}/renew`, {
        method: 'PUT',
        body: { clientId },
      }).catch(() => undefined);
    }, renewEvery);
    window.addEventListener('pagehide', release);

    return () => {
      closed = true;
      window.clearInterval(renewal);
      window.removeEventListener('pagehide', release);
      release();
    };
  }, [projectId, method, path]);

  return taken;
}
