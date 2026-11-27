import { KeyRound } from 'lucide-react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';

import { useSessionStore } from '@/entities/session/sessionStore';
import { AuthForm } from '@/features/auth/ui/AuthForm';
import { appEnv } from '@/shared/config/env';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';

/** Where the visitor was headed before being sent to sign in, if the router recorded it. */
function readDestination(state: unknown): string {
  if (
    typeof state === 'object' &&
    state !== null &&
    'from' in state &&
    typeof state.from === 'string'
  ) {
    return state.from;
  }
  return '/';
}

function LoginPage() {
  const token = useSessionStore((state) => state.token);
  const signIn = useSessionStore((state) => state.signIn);
  const navigate = useNavigate();
  const location = useLocation();
  const destination = readDestination(location.state);

  if (token !== null) return <Navigate to={destination} replace />;

  return (
    <div className="grid min-h-screen place-items-center px-4 py-10">
      <Card className="card-porcelain w-full max-w-md">
        <CardHeader>
          <div className="mb-2 grid size-11 place-items-center rounded-2xl bg-primary text-primary-foreground">
            <KeyRound className="size-5" />
          </div>
          <CardTitle>Sign in to {appEnv.appName}</CardTitle>
          <CardDescription>Collaborate on OpenAPI documents with your team.</CardDescription>
        </CardHeader>
        <CardContent>
          <AuthForm
            onAuthenticated={(session) => {
              signIn({
                token: session.accessToken,
                expiresAt: session.expiresAt,
                user: session.user,
              });
              void navigate(destination, { replace: true });
            }}
          />
        </CardContent>
      </Card>
    </div>
  );
}

export default LoginPage;
