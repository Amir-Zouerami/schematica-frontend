import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useGateways } from '@/entities/gateways/gateways';
import { queryKeys } from '@/shared/api/queryKeys';
import { formatDate } from '@/shared/lib/formatDate';
import { ErrorText } from '@/shared/ui/porcelain/ErrorText';

/** Invitations waiting for the signed-in person. */
export function PendingInvitations() {
  const { access } = useGateways();
  const client = useQueryClient();
  const pending = useQuery({
    queryKey: queryKeys.myInvitations(),
    queryFn: ({ signal }) => access.myInvitations(signal),
  });
  const accept = useMutation({
    mutationFn: (invitationId: string) => access.accept(invitationId),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: queryKeys.myInvitations() });
      await client.invalidateQueries({ queryKey: queryKeys.projects.all() });
    },
  });
  if (pending.data === undefined || pending.data.length === 0) return null;

  return (
    <section className="card-porcelain mb-4 p-4">
      <h2 className="section-title">Invitations</h2>
      {pending.data.map((invitation) => (
        <div key={invitation.id} className="member">
          <span className="member-name">
            <bdi className="font-semibold">{invitation.projectName}</bdi> as {invitation.role}, from{' '}
            <bdi>{invitation.inviter.displayName}</bdi> · until {formatDate(invitation.expiresAt)}
          </span>
          <button
            type="button"
            className="button button-small button-main"
            disabled={accept.isPending}
            onClick={() => accept.mutate(invitation.id)}
          >
            Accept
          </button>
        </div>
      ))}
      <ErrorText errors={[accept.error]} />
    </section>
  );
}
