import { useMutation, useQuery } from '@tanstack/react-query';

import { useGateways } from '@/entities/gateways/gateways';
import { useSessionStore } from '@/entities/session/sessionStore';
import { queryKeys } from '@/shared/api/queryKeys';
import { ErrorText } from '@/shared/ui/porcelain/ErrorText';

/** Tells someone whose address is unconfirmed why invitations do not show, and what to do. */
export function UnconfirmedEmail() {
  const { auth } = useGateways();
  const user = useSessionStore((state) => state.user);
  const info = useQuery({
    queryKey: queryKeys.systemInfo(),
    queryFn: ({ signal }) => auth.systemInfo(signal),
  });
  const send = useMutation({ mutationFn: () => auth.sendVerificationLink() });
  if (user === null || user.emailVerified || info.data === undefined) return null;

  return (
    <section className="card-porcelain mb-4 p-4">
      <p>
        Your email address is not confirmed, so invitations sent to <bdi>{user.email}</bdi> are
        hidden.
      </p>
      {info.data.auth.emailVerificationByMail ? (
        <p className="hint-text">
          Open the link that was mailed to you.{' '}
          <button
            type="button"
            className="link-button"
            disabled={send.isPending}
            onClick={() => send.mutate()}
          >
            Send the link again
          </button>
          {send.isSuccess ? <span role="status"> Sent. Check your inbox.</span> : null}
        </p>
      ) : (
        <p className="hint-text">Ask an administrator to confirm it.</p>
      )}
      <ErrorText errors={[send.error]} />
    </section>
  );
}
