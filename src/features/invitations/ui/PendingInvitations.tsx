import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { MailOpen } from 'lucide-react';

import {
  acceptInvitation,
  listMyInvitations,
  myInvitationKeys,
} from '@/features/invitations/api/invitationApi';
import { projectKeys } from '@/features/projects/api/projectApi';
import { describeError } from '@/shared/api/errors';
import { formatDate } from '@/shared/lib/formatDate';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card';

/** Invitations addressed to the signed-in email. Renders nothing when there are none. */
export function PendingInvitations() {
  const queryClient = useQueryClient();
  const invitations = useQuery({
    queryKey: myInvitationKeys.pending,
    queryFn: ({ signal }) => listMyInvitations(signal),
  });
  const accept = useMutation({
    mutationFn: acceptInvitation,
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: myInvitationKeys.pending }),
        queryClient.invalidateQueries({ queryKey: projectKeys.all }),
      ]),
  });

  if (invitations.isError) {
    return <Alert tone="danger">{describeError(invitations.error)}</Alert>;
  }
  if (invitations.data === undefined || invitations.data.length === 0) return null;

  return (
    <Card className="luma-subtle-panel border-primary/40">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MailOpen className="size-5 text-primary" />
          Invitations
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {accept.isError ? <Alert tone="danger">{describeError(accept.error)}</Alert> : null}
        <ul className="divide-y text-sm">
          {invitations.data.map((invitation) => (
            <li
              key={invitation.id}
              className="flex flex-wrap items-center justify-between gap-3 py-2"
            >
              <div className="min-w-0">
                <p className="truncate font-medium" dir="auto">
                  {invitation.projectName}
                </p>
                <p className="text-xs text-muted-foreground">
                  <bdi>{invitation.inviter.displayName}</bdi> invited you as {invitation.role}.
                  Expires {formatDate(invitation.expiresAt)}.
                </p>
              </div>
              <Button
                size="sm"
                disabled={accept.isPending}
                onClick={() => accept.mutate(invitation.id)}
              >
                Accept
              </Button>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
