import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { useGateways } from '@/entities/gateways/gateways';
import { describeError } from '@/shared/api/errors';
import { queryKeys } from '@/shared/api/queryKeys';

/** Where a mailed confirmation link leads. It works whether or not anyone is signed in. */
function VerifyEmailPage() {
  const { auth } = useGateways();
  const client = useQueryClient();
  // The token travels in the fragment, which browsers never send to a server.
  const [token] = useState(
    () => new URLSearchParams(window.location.hash.slice(1)).get('token') ?? '',
  );

  useEffect(() => {
    window.history.replaceState(null, '', window.location.pathname);
  }, []);

  // A query, not an effect, so the single-use token is sent once however often this renders.
  const confirmation = useQuery({
    queryKey: queryKeys.emailConfirmation(token),
    queryFn: async () => {
      await auth.confirmEmail(token);
      await client.invalidateQueries({ queryKey: queryKeys.me() });
      return true;
    },
    enabled: token !== '',
    retry: false,
    staleTime: Number.POSITIVE_INFINITY,
  });
  const failure =
    token === ''
      ? 'This confirmation link is incomplete.'
      : confirmation.isError
        ? describeError(confirmation.error)
        : null;

  return (
    <main className="login">
      <div className="login-card">
        {failure !== null ? (
          <p className="error-text" role="alert">
            {failure}
          </p>
        ) : (
          <p role="status">
            {confirmation.isSuccess ? 'Your email address is confirmed.' : 'Confirming…'}
          </p>
        )}
        <Link className="button" to="/">
          Continue
        </Link>
      </div>
    </main>
  );
}

export default VerifyEmailPage;
