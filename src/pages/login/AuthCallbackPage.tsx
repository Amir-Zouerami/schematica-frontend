import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';

import { useGateways } from '@/entities/gateways/gateways';
import { useSessionStore } from '@/entities/session/sessionStore';
import { describeError } from '@/shared/api/errors';

/** Reads the result of GitLab sign-in from the address fragment, which no server ever sees. */
function readFragment() {
  const values = new URLSearchParams(window.location.hash.slice(1));
  return {
    token: values.get('token'),
    expiresAt: values.get('expiresAt'),
    error: values.get('error'),
  };
}

function AuthCallbackPage() {
  const { auth } = useGateways();
  const signIn = useSessionStore((state) => state.signIn);
  const signedIn = useSessionStore((state) => state.token !== null);
  const [result] = useState(readFragment);
  const { token, expiresAt } = result;

  const profile = useQuery({
    queryKey: ['auth', 'external', token],
    queryFn: async () => {
      // The token has to be in the session before the profile can be asked for with it.
      useSessionStore.setState({ token });
      const user = await auth.me();
      signIn({ token: token ?? '', expiresAt: expiresAt ?? '', user });
      window.history.replaceState(null, '', window.location.pathname);
      return user;
    },
    enabled: token !== null,
    retry: false,
  });

  if (signedIn && profile.isSuccess) return <Navigate to="/" replace />;
  const failure =
    result.error ??
    (token === null ? 'No sign-in result was received.' : null) ??
    (profile.isError ? describeError(profile.error) : null);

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
