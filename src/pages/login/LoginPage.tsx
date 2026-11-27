import { Navigate, useLocation, useNavigate } from 'react-router-dom';

import { useSessionStore } from '@/entities/session/sessionStore';
import { SignInForm } from '@/features/auth/SignInForm';
import { appEnv } from '@/shared/config/env';

/** Where the visitor was headed before being sent to sign in, if the router recorded it. */
function readDestination(state: unknown): string {
  return typeof state === 'object' &&
    state !== null &&
    'from' in state &&
    typeof state.from === 'string'
    ? state.from
    : '/';
}

function LoginPage() {
  const token = useSessionStore((state) => state.token);
  const signIn = useSessionStore((state) => state.signIn);
  const navigate = useNavigate();
  const destination = readDestination(useLocation().state);

  if (token !== null) return <Navigate to={destination} replace />;

  return (
    <main className="login">
      <div className="login-card">
        <span className="brand-mark !size-13 !rounded-2xl" />
        <div>
          <h1 className="text-2xl font-bold text-[var(--strong)]">{appEnv.appName} API Docs</h1>
          <p className="hint-text">Enter your credentials to access the platform.</p>
        </div>
        <SignInForm
          onSignedIn={(session) => {
            signIn({
              token: session.accessToken,
              expiresAt: session.expiresAt,
              user: session.user,
            });
            void navigate(destination, { replace: true });
          }}
        />
        <p className="hint-text">No account? Ask whoever runs this Schematica for one.</p>
      </div>
    </main>
  );
}

export default LoginPage;
