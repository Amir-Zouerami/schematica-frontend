import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { z } from 'zod';

import { userSchema, type User } from '@/features/auth/api/authSchemas';

const persistedSessionSchema = z.object({
  token: z.string().nullable(),
  expiresAt: z.string().nullable(),
  user: userSchema.nullable(),
});

interface SessionState {
  token: string | null;
  expiresAt: string | null;
  user: User | null;
  signIn: (session: { token: string; expiresAt: string; user: User }) => void;
  updateUser: (user: User) => void;
  signOut: () => void;
}

/** The signed-in session. Only the bearer token and the profile are kept, and only in this browser. */
export const useSessionStore = create<SessionState>()(
  persist(
    (set) => ({
      token: null,
      expiresAt: null,
      user: null,
      signIn: ({ token, expiresAt, user }) => set({ token, expiresAt, user }),
      updateUser: (user) => set({ user }),
      signOut: () => set({ token: null, expiresAt: null, user: null }),
    }),
    {
      name: 'schematica-session',
      storage: createJSONStorage(() => localStorage),
      partialize: ({ token, expiresAt, user }) => ({ token, expiresAt, user }),
      /** A token that has already expired is dropped instead of being sent to the server. */
      merge: (persisted, current) => {
        const stored = persistedSessionSchema.safeParse(persisted);
        if (!stored.success) return current;
        const { expiresAt } = stored.data;
        const expired = expiresAt !== null && Date.parse(expiresAt) <= Date.now();
        return expired ? current : { ...current, ...stored.data };
      },
    },
  ),
);

export function isSignedIn() {
  return useSessionStore.getState().token !== null;
}
