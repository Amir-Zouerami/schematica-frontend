import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { type FormEvent, useState } from 'react';

import type { ProjectRole } from '@/entities/access/accessGateway';

import { useGateways } from '@/entities/gateways/gateways';
import { RoleSelect } from '@/features/access/RoleSelect';
import { queryKeys } from '@/shared/api/queryKeys';
import { formatDate } from '@/shared/lib/formatDate';
import { ErrorText } from '@/shared/ui/porcelain/ErrorText';

/** Invites people who have no account yet, or are not in the project, by email. */
export function InvitationsPanel(props: { projectId: string; canManage: boolean }) {
  const { projectId, canManage } = props;
  const { access } = useGateways();
  const client = useQueryClient();
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<ProjectRole>('viewer');
  const queryKey = queryKeys.invitations(projectId);
  const list = useQuery({
    queryKey,
    queryFn: ({ signal }) => access.invitations(projectId, signal),
  });
  const refresh = () => client.invalidateQueries({ queryKey });
  const invite = useMutation({
    mutationFn: () => access.invite(projectId, email.trim(), role),
    onSuccess: async () => {
      setEmail('');
      await refresh();
    },
  });
  const revoke = useMutation({
    mutationFn: (id: string) => access.revokeInvitation(projectId, id),
    onSuccess: refresh,
  });
  const pending = list.data?.filter((invitation) => invitation.status === 'pending') ?? [];
  const send = (event: FormEvent) => {
    event.preventDefault();
    invite.mutate();
  };

  return (
    <section>
      <h3 className="section-title !mb-1">Invitations</h3>
      {pending.map((invitation) => (
        <div key={invitation.id} className="member">
          <span className="member-name">
            <bdi>{invitation.email}</bdi>
            <span className="hint-text block">
              {invitation.role} · until {formatDate(invitation.expiresAt)}
            </span>
          </span>
          {canManage ? (
            <button
              type="button"
              className="link-button"
              onClick={() => revoke.mutate(invitation.id)}
            >
              Revoke
            </button>
          ) : null}
        </div>
      ))}
      {canManage ? (
        <form className="row-wrap mt-2" onSubmit={send}>
          <input
            className="control control-small flex-1"
            type="email"
            required
            aria-label="Email to invite"
            placeholder="name@example.com"
            dir="ltr"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
          <RoleSelect label="Role of the invitation" value={role} onChange={setRole} />
          <button type="submit" className="button button-small" disabled={invite.isPending}>
            Invite
          </button>
        </form>
      ) : null}
      <ErrorText errors={[list.error, invite.error, revoke.error]} />
    </section>
  );
}
