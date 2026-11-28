import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import type { User } from '@/entities/auth/authGateway';

import { useGateways } from '@/entities/gateways/gateways';
import { Avatar } from '@/entities/people/Avatar';
import { teamsQuery } from '@/entities/people/queries';
import { useSessionStore } from '@/entities/session/sessionStore';
import { PictureModal } from '@/features/account/PictureModal';
import { adminUsersQuery } from '@/features/admin/queries';
import { UserForm } from '@/features/admin/UserForm';
import { queryKeys } from '@/shared/api/queryKeys';
import { formatDateTime } from '@/shared/lib/formatDate';
import { usePaged } from '@/shared/lib/usePaged';
import { ErrorText } from '@/shared/ui/porcelain/ErrorText';
import { ConfirmModal } from '@/shared/ui/porcelain/Modal';
import { Pager } from '@/shared/ui/porcelain/Pager';

export function UsersPanel() {
  const { admin, people } = useGateways();
  const client = useQueryClient();
  const selfId = useSessionStore((state) => state.user?.id);
  const users = useQuery(adminUsersQuery(admin));
  const teams = useQuery(teamsQuery(people));
  const [editing, setEditing] = useState<User | 'new' | null>(null);
  const [picture, setPicture] = useState<User | null>(null);
  const [deactivating, setDeactivating] = useState<User | null>(null);
  const list = usePaged(users.data ?? [], (user) => `${user.displayName} ${user.email}`);
  const refresh = async () => {
    await client.invalidateQueries({ queryKey: queryKeys.admin.users() });
    await client.invalidateQueries({ queryKey: queryKeys.people() });
  };
  const setStatus = useMutation({
    mutationFn: (user: User) =>
      admin.updateUser(user.id, { status: user.status === 'active' ? 'disabled' : 'active' }),
    onSuccess: async () => {
      setDeactivating(null);
      await refresh();
    },
  });
  const confirmEmail = useMutation({
    mutationFn: (user: User) => admin.updateUser(user.id, { emailVerified: true }),
    onSuccess: refresh,
  });
  const teamsOf = (userId: string) =>
    (teams.data ?? [])
      .filter((team) => team.memberIds.includes(userId))
      .map((team) => team.name)
      .join(', ');

  return (
    <div className="stack">
      <div className="row-wrap">
        <input
          className="control control-small w-64"
          aria-label="Search users"
          placeholder="Search by name or email…"
          dir="auto"
          value={list.search}
          onChange={(event) => list.setSearch(event.target.value)}
        />
        <button
          type="button"
          className="button button-small button-main push-end"
          onClick={() => setEditing('new')}
        >
          Create account
        </button>
      </div>
      {editing === null ? null : (
        <UserForm
          key={editing === 'new' ? 'new' : editing.id}
          user={editing === 'new' ? null : editing}
          isSelf={editing !== 'new' && editing.id === selfId}
          onSaved={async () => {
            setEditing(null);
            await refresh();
          }}
          onCancel={() => setEditing(null)}
        />
      )}
      <ErrorText errors={[users.error, setStatus.error, confirmEmail.error]} />
      <div className="table-scroll">
        <table className="data-table data-table-stack">
          <thead>
            <tr>
              <th>User</th>
              <th>Role</th>
              <th>Teams</th>
              <th>Last sign-in</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {list.items.map((user) => (
              <tr key={user.id} className={user.status === 'active' ? '' : 'opacity-60'}>
                <td>
                  <span className="flex items-center gap-2">
                    <Avatar userId={user.id} name={user.displayName} />
                    <span>
                      <bdi className="block font-semibold">{user.displayName}</bdi>
                      <span className="hint-text block">
                        {user.email}
                        {user.emailVerified ? null : <span className="tag ms-1">unconfirmed</span>}
                      </span>
                    </span>
                  </span>
                </td>
                <td data-label="Role">
                  <span className="tag">{user.systemRole}</span>
                  {user.status === 'active' ? null : <span className="tag ms-1">deactivated</span>}
                </td>
                <td dir="auto" data-label={teamsOf(user.id) === '' ? undefined : 'Teams'}>
                  {teamsOf(user.id)}
                </td>
                <td data-label="Last sign-in">
                  {user.lastLoginAt === null ? 'Never' : formatDateTime(user.lastLoginAt)}
                </td>
                <td className="cell-actions">
                  <button type="button" className="link-button" onClick={() => setEditing(user)}>
                    Edit
                  </button>
                  <button type="button" className="link-button" onClick={() => setPicture(user)}>
                    Photo
                  </button>
                  {user.emailVerified ? null : (
                    <button
                      type="button"
                      className="link-button"
                      disabled={confirmEmail.isPending}
                      onClick={() => confirmEmail.mutate(user)}
                    >
                      Confirm email
                    </button>
                  )}
                  {user.id === selfId ? null : (
                    <button
                      type="button"
                      className="link-button"
                      onClick={() =>
                        user.status === 'active' ? setDeactivating(user) : setStatus.mutate(user)
                      }
                    >
                      {user.status === 'active' ? 'Deactivate' : 'Activate'}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {users.isSuccess && list.items.length === 0 ? <p className="empty">No users found.</p> : null}
      <Pager page={list.page} totalPages={list.totalPages} onPage={list.setPage} />
      {picture === null ? null : (
        <PictureModal
          userId={picture.id}
          name={picture.displayName}
          upload={(data) => admin.setPicture(picture.id, data)}
          onClose={() => setPicture(null)}
        />
      )}
      {deactivating === null ? null : (
        <ConfirmModal
          title="Deactivate account?"
          confirmLabel="Deactivate"
          pending={setStatus.isPending}
          error={setStatus.error?.message ?? null}
          onConfirm={() => setStatus.mutate(deactivating)}
          onCancel={() => setDeactivating(null)}
        >
          <bdi>{deactivating.displayName}</bdi> is signed out everywhere and cannot sign in again
          until the account is activated.
        </ConfirmModal>
      )}
    </div>
  );
}
