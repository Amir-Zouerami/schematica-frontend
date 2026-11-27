import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';

import { useGateways } from '@/entities/gateways/gateways';
import { useSessionStore } from '@/entities/session/sessionStore';
import { finishExternalSignIn, startedExternalSignIn } from '@/features/auth/externalSignIn';
import { describeError } from '@/shared/api/errors';
import { queryKeys } from '@/shared/api/queryKeys';

/** Reads the result of GitLab sign-in from the address fragment, which no server ever sees. */
function readFragment() {
  const values = new URLSearchParams(window.location.hash.slice(1));
  const token = values.get('token');
  const expiresAt = values.get('expiresAt');
  const error = values.get('error');
  if (token === null || expiresAt === null) {
    return { session: null, error: error ?? 'No sign-in result was received.' };
  }
  return startedExternalSignIn()
    ? { session: { token, expiresAt }, error: null }
    : { session: null, error: 'This sign-in was not started here. Please try again.' };
}

function AuthCallbackPage() {
  const { auth } = useGateways();
  const signIn = useSessionStore((state) => state.signIn);
  const [result] = useState(readFragment);
  const { session } = result;

  useEffect(() => {
    // The token must not stay in the address bar or the history.
    window.history.replaceState(null, '', window.location.pathname);
    finishExternalSignIn();
  }, []);

  const profile = useQuery({
    queryKey: queryKeys.externalSignIn(session?.token),
    queryFn: async () => {
      if (session === null) throw new Error('There is no sign-in to finish.');
      // The token has to be in the session before the profile can be asked for with it.
      useSessionStore.setState({ token: session.token });
      const user = await auth.me();
      signIn({ ...session, user });
      return user;
    },
    enabled: session !== null,
    retry: false,
  });

  if (profile.isSuccess) return <Navigate to="/" replace />;
  const failure = result.error ?? (profile.isError ? describeError(profile.error) : null);

  return (
    <main className="login">
      <div className="login-card">
        {failure === null ? (
          <p>Signing you in…</p>
        ) : (
          <>
            <h1 className="text-xl font-bold text-[var(--strong)]">Authentication failed</h1>
            <p className="error-text">{failure}</p>
            <Link className="button" to="/login">
              Back to sign in
            </Link>
          </>
        )}
      </div>
    </main>
  );
}

export default AuthCallbackPage;
