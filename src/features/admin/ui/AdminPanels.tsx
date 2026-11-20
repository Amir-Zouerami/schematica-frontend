import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  adminKeys,
  createBackup,
  getIntegrity,
  listBackups,
  listUsers,
  pruneSessions,
  updateUser,
} from '@/features/admin/api/adminApi';
import { useSessionStore } from '@/entities/session/sessionStore';
import { describeError } from '@/shared/api/errors';
import { formatDateTime } from '@/shared/lib/formatDate';
import { Alert } from '@/shared/ui/alert';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card';

export function UsersPanel() {
  const queryClient = useQueryClient();
  const currentUserId = useSessionStore((state) => state.user?.id);
  const users = useQuery({ queryKey: adminKeys.users, queryFn: ({ signal }) => listUsers(signal) });
  const change = useMutation({
    mutationFn: (input: {
      id: string;
      status?: 'active' | 'disabled';
      systemRole?: 'admin' | 'member';
    }) =>
      updateUser(input.id, {
        ...(input.status === undefined ? {} : { status: input.status }),
        ...(input.systemRole === undefined ? {} : { systemRole: input.systemRole }),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: adminKeys.users }),
  });

  return (
    <Card className="luma-subtle-panel">
      <CardHeader>
        <CardTitle>Users</CardTitle>
        <CardDescription>Disabling a user signs them out everywhere.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {users.isError ? <Alert tone="danger">{describeError(users.error)}</Alert> : null}
        {change.isError ? <Alert tone="danger">{describeError(change.error)}</Alert> : null}
        <div className="overflow-x-auto rounded-xl border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-3 py-2">User</th>
                <th className="px-3 py-2">Role</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2">Last sign-in</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody>
              {users.data?.map((user) => (
                <tr key={user.id} className="border-t">
                  <td className="px-3 py-2">
                    <div className="font-medium" dir="auto">
                      {user.displayName}
                    </div>
                    <div className="text-xs text-muted-foreground">{user.email}</div>
                  </td>
                  <td className="px-3 py-2">
                    <Badge variant={user.systemRole === 'admin' ? 'default' : 'secondary'}>
                      {user.systemRole}
                    </Badge>
                  </td>
                  <td className="px-3 py-2">
                    <Badge variant={user.status === 'active' ? 'outline' : 'destructive'}>
                      {user.status}
                    </Badge>
                  </td>
                  <td className="px-3 py-2 text-muted-foreground">
                    {user.lastLoginAt === null ? 'Never' : formatDateTime(user.lastLoginAt)}
                  </td>
                  <td className="space-x-2 px-3 py-2 text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={change.isPending || user.id === currentUserId}
                      onClick={() =>
                        change.mutate({
                          id: user.id,
                          systemRole: user.systemRole === 'admin' ? 'member' : 'admin',
                        })
                      }
                    >
                      Make {user.systemRole === 'admin' ? 'member' : 'admin'}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={change.isPending || user.id === currentUserId}
                      onClick={() =>
                        change.mutate({
                          id: user.id,
                          status: user.status === 'active' ? 'disabled' : 'active',
                        })
                      }
                    >
                      {user.status === 'active' ? 'Disable' : 'Enable'}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

export function DataPanel() {
  const queryClient = useQueryClient();
  const integrity = useQuery({
    queryKey: adminKeys.integrity,
    queryFn: ({ signal }) => getIntegrity(signal),
  });
  const backups = useQuery({
    queryKey: adminKeys.backups,
    queryFn: ({ signal }) => listBackups(signal),
  });
  const backup = useMutation({
    mutationFn: createBackup,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: adminKeys.backups }),
  });
  const prune = useMutation({ mutationFn: pruneSessions });

  return (
    <Card className="luma-subtle-panel">
      <CardHeader>
        <CardTitle>Data and backups</CardTitle>
        <CardDescription>
          A backup taken on SQLite restores onto PostgreSQL, and the other way round.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {integrity.isError ? <Alert tone="danger">{describeError(integrity.error)}</Alert> : null}
        {integrity.data !== undefined ? (
          <Alert tone={integrity.data.valid ? 'success' : 'warning'}>
            <p className="font-medium">
              {integrity.data.valid
                ? 'The database is healthy.'
                : `${integrity.data.issueCount} integrity issues found.`}
            </p>
            <p className="text-xs text-muted-foreground">
              {integrity.data.provider} · schema v{integrity.data.schemaVersion} ·{' '}
              {integrity.data.recordCount} records · checked{' '}
              {formatDateTime(integrity.data.checkedAt)}
            </p>
          </Alert>
        ) : null}

        <div className="flex flex-wrap gap-2">
          <Button onClick={() => backup.mutate()} disabled={backup.isPending}>
            {backup.isPending ? 'Creating backup…' : 'Create backup'}
          </Button>
          <Button variant="outline" onClick={() => prune.mutate()} disabled={prune.isPending}>
            Remove expired sessions
          </Button>
        </div>
        {backup.isError ? <Alert tone="danger">{describeError(backup.error)}</Alert> : null}
        {prune.isSuccess ? (
          <Alert tone="success">Expired sessions and tokens were removed.</Alert>
        ) : null}

        <ul className="divide-y text-sm">
          {backups.data?.length === 0 ? (
            <li className="py-2 text-muted-foreground">No backups yet.</li>
          ) : null}
          {backups.data?.map((item) => (
            <li key={item.id} className="flex items-center justify-between py-2">
              <span className="font-mono text-xs">{item.id}</span>
              <span className="text-xs text-muted-foreground">
                {formatDateTime(item.createdAt)} · {(item.sizeBytes / 1024).toFixed(1)} KB
              </span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
