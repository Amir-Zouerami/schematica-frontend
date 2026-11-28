import { beforeEach, describe, expect, it, vi } from 'vitest';

const user = {
  id: 'u1',
  email: 'a@example.com',
  displayName: 'Amir',
  status: 'active',
  systemRole: 'member',
  emailVerified: true,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  lastLoginAt: null,
};

function stubStorage(stored: unknown) {
  const data = new Map<string, string>();
  if (stored !== undefined)
    data.set('schematica-session', JSON.stringify({ state: stored, version: 0 }));
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  });
}

async function loadStore() {
  vi.resetModules();
  return (await import('@/entities/session/sessionStore')).useSessionStore;
}

beforeEach(() => {
  vi.unstubAllGlobals();
});

describe('session store', () => {
  it('restores a saved session that has not expired', async () => {
    stubStorage({ token: 't', expiresAt: new Date(Date.now() + 60_000).toISOString(), user });

    const store = await loadStore();

    expect(store.getState().token).toBe('t');
    expect(store.getState().user?.displayName).toBe('Amir');
  });

  it('drops a saved session whose token has already expired', async () => {
    stubStorage({ token: 't', expiresAt: new Date(Date.now() - 60_000).toISOString(), user });

    const store = await loadStore();

    expect(store.getState().token).toBeNull();
  });

  it('ignores saved data that is not shaped like a session', async () => {
    stubStorage({ token: 123, user: 'nope' });

    const store = await loadStore();

    expect(store.getState().token).toBeNull();
  });

  it('forgets everything on sign-out', async () => {
    stubStorage({ token: 't', expiresAt: new Date(Date.now() + 60_000).toISOString(), user });
    const store = await loadStore();

    store.getState().signOut();

    expect(store.getState()).toMatchObject({ token: null, user: null, expiresAt: null });
  });
});
