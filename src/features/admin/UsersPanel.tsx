import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useState } from 'react';

import type { SystemRole, User } from '@/entities/auth/authGateway';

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

type RoleFilter = 'all' | SystemRole;

const roleFilters: { key: RoleFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'admin', label: 'Admin' },
  { key: 'member', label: 'Member' },
  { key: 'guest', label: 'Guest' },
];

export function UsersPanel({ startCreating = false }: { startCreating?: boolean }) {
  const { admin, people } = useGateways();
  const client = useQueryClient();
  const selfId = useSessionStore((state) => state.user?.id);
  const users = useQuery(adminUsersQuery(admin));
  const teams = useQuery(teamsQuery(people));
  const [editing, setEditing] = useState<User | 'new' | null>(startCreating ? 'new' : null);
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all');
  const [picture, setPicture] = useState<User | null>(null);
  const [deactivating, setDeactivating] = useState<User | null>(null);

  const filtered = (users.data ?? []).filter(
    (user) => roleFilter === 'all' || user.systemRole === roleFilter,
  );
  const list = usePaged(filtered, (user) => `${user.displayName} ${user.email}`);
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
    (teams.data ?? []).filter((team) => team.memberIds.includes(userId));

  return (
    <>
      <div className="admin-page-head">
        <div>
          <h1>Users</h1>
          <p>Create accounts, assign system roles, confirm email addresses and manage access.</p>
        </div>
        <button type="button" className="button button-main" onClick={() => setEditing('new')}>
          <Plus className="size-4" />
          Create account
        </button>
      </div>

      {editing === null ? null : (
        <div className="admin-card admin-form-card">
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
        </div>
      )}

      <ErrorText errors={[users.error, setStatus.error, confirmEmail.error]} />

      <div className="admin-card overflow-hidden">
        <div className="admin-toolbar">
          <input
            className="control control-small w-64"
            aria-label="Search users"
            placeholder="Search by name or email…"
            dir="auto"
            value={list.search}
            onChange={(event) => list.setSearch(event.target.value)}
          />
          <div className="segmented" role="group" aria-label="Filter by role">
            {roleFilters.map((item) => (
              <button
                key={item.key}
                type="button"
                aria-pressed={roleFilter === item.key}
                onClick={() => {
                  setRoleFilter(item.key);
                  list.setPage(1);
                }}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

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
              {list.items.map((user) => {
                const userTeams = teamsOf(user.id);
                return (
                  <tr key={user.id} className={user.status === 'active' ? '' : 'opacity-60'}>
                    <td>
                      <span className="flex items-center gap-2.5">
                        <Avatar userId={user.id} name={user.displayName} />
                        <span>
                          <span className="flex items-center gap-1.5">
                            <bdi className="font-semibold text-[var(--strong)]">
                              {user.displayName}
                            </bdi>
                            {user.id === selfId ? (
                              <span className="admin-badge">you</span>
                            ) : null}
                            {user.emailVerified ? null : (
                              <span className="admin-badge admin-badge-warn">unconfirmed</span>
                            )}
                          </span>
                          <span className="hint-text block">{user.email}</span>
                        </span>
                      </span>
                    </td>
                    <td data-label="Role">
                      <span className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={
                            user.systemRole === 'admin'
                              ? 'admin-badge admin-badge-admin'
                              : 'admin-badge'
                          }
                        >
                          {user.systemRole}
                        </span>
                        {user.status === 'active' ? null : (
                          <span className="admin-badge admin-badge-danger">deactivated</span>
                        )}
                      </span>
                    </td>
                    <td data-label={userTeams.length === 0 ? undefined : 'Teams'}>
                      {userTeams.length === 0 ? (
                        <span className="hint-text">—</span>
                      ) : (
                        <span className="flex flex-wrap gap-1.5">
                          {userTeams.map((team) => (
                            <span key={team.id} className="admin-badge" dir="auto">
                              {team.name}
                            </span>
                          ))}
                        </span>
                      )}
                    </td>
                    <td data-label="Last sign-in">
                      {user.lastLoginAt === null ? 'Never' : formatDateTime(user.lastLoginAt)}
                    </td>
                    <td className="cell-actions">
                      {user.emailVerified ? null : (
                        <button
                          type="button"
                          className="link-button !text-[var(--link)]"
                          disabled={
                            confirmEmail.isPending && confirmEmail.variables?.id === user.id
                          }
                          onClick={() => confirmEmail.mutate(user)}
                        >
                          Confirm email
                        </button>
                      )}
                      <button type="button" className="link-button" onClick={() => setEditing(user)}>
                        Edit
                      </button>
                      <button type="button" className="link-button" onClick={() => setPicture(user)}>
                        Photo
                      </button>
                      {user.id === selfId ? null : (
                        <button
                          type="button"
                          className={
                            user.status === 'active'
                              ? 'link-button !text-[var(--danger)]'
                              : 'link-button !text-[var(--ok)]'
                          }
                          onClick={() =>
                            user.status === 'active'
                              ? setDeactivating(user)
                              : setStatus.mutate(user)
                          }
                        >
                          {user.status === 'active' ? 'Deactivate' : 'Activate'}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {users.isSuccess && list.items.length === 0 ? (
          <p className="empty">No users found.</p>
        ) : null}

        <div className="admin-card-footer">
          <span>
            {list.totalItems} {list.totalItems === 1 ? 'user' : 'users'}
          </span>
          <Pager page={list.page} totalPages={list.totalPages} onPage={list.setPage} />
        </div>
      </div>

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
    </>
  );
}
