import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { useSessionStore } from '@/entities/session/sessionStore';
import {
  inviteMember,
  listInvitations,
  listMembers,
  memberKeys,
  removeMember,
  revokeInvitation,
  setMemberRole,
} from '@/features/members/api/memberApi';
import { projectRoleSchema, type ProjectRole } from '@/features/projects/api/projectSchemas';
import { describeError } from '@/shared/api/errors';
import { Alert } from '@/shared/ui/alert';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';
import { Field } from '@/shared/ui/field';
import { Input } from '@/shared/ui/input';
import { Select } from '@/shared/ui/select';

const roles: readonly ProjectRole[] = ['owner', 'editor', 'viewer'];

const inviteSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.'),
  role: projectRoleSchema,
});
type InviteValues = z.infer<typeof inviteSchema>;

function RoleSelect({
  value,
  onChange,
  label,
}: {
  value: ProjectRole;
  onChange: (role: ProjectRole) => void;
  label: string;
}) {
  return (
    <Select
      aria-label={label}
      className="w-32"
      value={value}
      onChange={(event) => {
        const next = projectRoleSchema.safeParse(event.target.value);
        if (next.success) onChange(next.data);
      }}
    >
      {roles.map((role) => (
        <option key={role} value={role}>
          {role}
        </option>
      ))}
    </Select>
  );
}

export function MembersPanel({ projectId }: { projectId: string }) {
  const queryClient = useQueryClient();
  const currentUserId = useSessionStore((state) => state.user?.id);

  const members = useQuery({
    queryKey: memberKeys.members(projectId),
    queryFn: ({ signal }) => listMembers(projectId, signal),
  });
  const invitations = useQuery({
    queryKey: memberKeys.invitations(projectId),
    queryFn: ({ signal }) => listInvitations(projectId, signal),
  });

  const refreshMembers = () =>
    queryClient.invalidateQueries({ queryKey: memberKeys.members(projectId) });
  const refreshInvitations = () =>
    queryClient.invalidateQueries({ queryKey: memberKeys.invitations(projectId) });

  const changeRole = useMutation({
    mutationFn: (input: { userId: string; role: ProjectRole }) =>
      setMemberRole(projectId, input.userId, input.role),
    onSuccess: refreshMembers,
  });
  const remove = useMutation({
    mutationFn: (userId: string) => removeMember(projectId, userId),
    onSuccess: refreshMembers,
  });
  const invite = useMutation({
    mutationFn: (values: InviteValues) => inviteMember(projectId, values.email, values.role),
    onSuccess: async () => {
      form.reset();
      await refreshInvitations();
    },
  });
  const revoke = useMutation({
    mutationFn: (id: string) => revokeInvitation(projectId, id),
    onSuccess: refreshInvitations,
  });

  const form = useForm<InviteValues>({
    resolver: zodResolver(inviteSchema),
    defaultValues: { email: '', role: 'editor' },
  });
  const { errors } = form.formState;
  const failure = [changeRole, remove, revoke].find((mutation) => mutation.isError)?.error;

  return (
    <Card className="luma-subtle-panel">
      <CardHeader>
        <CardTitle>People</CardTitle>
        <CardDescription>
          Owners manage the project, editors change the document, viewers read it.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {members.isError ? <Alert tone="danger">{describeError(members.error)}</Alert> : null}
        {failure !== undefined ? <Alert tone="danger">{describeError(failure)}</Alert> : null}

        <ul className="divide-y text-sm">
          {members.data?.map((member) => {
            const name = member.displayName ?? member.userId;
            return (
              <li
                key={member.userId}
                className="flex flex-wrap items-center justify-between gap-2 py-2"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium">
                    <bdi>{name}</bdi>
                    {member.userId === currentUserId ? <Badge className="ml-2">you</Badge> : null}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {member.email ?? 'No account on this server'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <RoleSelect
                    label={`Role for ${name}`}
                    value={member.role}
                    onChange={(role) => changeRole.mutate({ userId: member.userId, role })}
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Remove ${name}`}
                    disabled={remove.isPending}
                    onClick={() => remove.mutate(member.userId)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>

        <section className="space-y-3">
          <h3 className="font-medium">Invite someone</h3>
          <form
            className="grid gap-3 sm:grid-cols-[1fr_9rem_auto] sm:items-end"
            noValidate
            onSubmit={(event) =>
              void (event.preventDefault(), form.handleSubmit((values) => invite.mutate(values))())
            }
          >
            <Field id="invite-email" label="Email" error={errors.email?.message}>
              <Input
                id="invite-email"
                type="email"
                aria-invalid={errors.email !== undefined}
                {...form.register('email')}
              />
            </Field>
            <Field id="invite-role" label="Role">
              <Select id="invite-role" {...form.register('role')}>
                {roles.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </Select>
            </Field>
            <Button type="submit" disabled={invite.isPending}>
              Send invite
            </Button>
          </form>
          {invite.isError ? <Alert tone="danger">{describeError(invite.error)}</Alert> : null}
          <ul className="divide-y text-sm">
            {invitations.data
              ?.filter((invitation) => invitation.status === 'pending')
              .map((invitation) => (
                <li key={invitation.id} className="flex items-center justify-between gap-2 py-2">
                  <span className="truncate">
                    {invitation.email} <Badge variant="secondary">{invitation.role}</Badge>
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={revoke.isPending}
                    onClick={() => revoke.mutate(invitation.id)}
                  >
                    Revoke
                  </Button>
                </li>
              ))}
          </ul>
        </section>
      </CardContent>
    </Card>
  );
}
