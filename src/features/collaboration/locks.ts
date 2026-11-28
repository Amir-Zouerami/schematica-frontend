import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import { useGateways } from '@/entities/gateways/gateways';
import { useSessionStore } from '@/entities/session/sessionStore';
import { isApiError } from '@/shared/api/errors';
import { queryKeys } from '@/shared/api/queryKeys';
import { randomId } from '@/shared/lib/randomId';

const keyOf = (method: string, path: string) => `${method.toLowerCase()} ${path}`;
const renewEvery = 45_000;

/** Which requests someone else is editing right now, by request key. */
export function useLocks(projectId: string): ReadonlyMap<string, string> {
  const { collaboration } = useGateways();
  const userId = useSessionStore((state) => state.user?.id);
  const locks = useQuery({
    queryKey: queryKeys.locks(projectId),
    queryFn: ({ signal }) => collaboration.locks(projectId, signal),
    refetchInterval: 10_000,
  });
  return new Map(
    (locks.data ?? [])
      .filter((lock) => lock.ownerId !== userId)
      .map((lock) => [keyOf(lock.method, lock.path), lock.ownerName]),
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
  const { collaboration } = useGateways();
  const [taken, setTaken] = useState<string | null>(null);
  const method = target?.method;
  const path = target?.path;

  useEffect(() => {
    if (method === undefined || path === undefined) return undefined;
    let lockId: string | null = null;
    let closed = false;
    const clientId = randomId();
    const release = () => {
      if (lockId === null) return;
      void collaboration.releaseLock(projectId, lockId).catch(() => undefined);
      lockId = null;
    };

    const acquire = () =>
      collaboration.acquireLock(projectId, { method, path }, clientId).then(
        (id) => {
          lockId = id;
          if (closed) release();
          else setTaken(null);
        },
        (error: unknown) => {
          if (!closed && isApiError(error) && error.status === 409) {
            setTaken(
              'Someone else is editing this request. Saving will not overwrite their work without asking.',
            );
          }
        },
      );
    // A lock can be gone: expired while the computer slept, or released by this person's other tab.
    const hold = () => {
      if (lockId === null) return acquire();
      return collaboration.renewLock(projectId, lockId, clientId).catch((error: unknown) => {
        if (closed || !isApiError(error) || error.status !== 404) return undefined;
        lockId = null;
        return acquire();
      });
    };

    void acquire();
    const renewal = window.setInterval(() => void hold(), renewEvery);
    window.addEventListener('pagehide', release);

    return () => {
      closed = true;
      window.clearInterval(renewal);
      window.removeEventListener('pagehide', release);
      release();
    };
  }, [collaboration, projectId, method, path]);

  return taken;
}
