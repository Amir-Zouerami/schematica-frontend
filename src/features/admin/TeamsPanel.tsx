import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import type { Team } from '@/entities/people/peopleGateway';

import { useGateways } from '@/entities/gateways/gateways';
import { teamsQuery } from '@/entities/people/queries';
import { adminUsersQuery } from '@/features/admin/queries';
import { TeamForm } from '@/features/admin/TeamForm';
import { isStaleWrite } from '@/shared/api/errors';
import { queryKeys } from '@/shared/api/queryKeys';
import { usePaged } from '@/shared/lib/usePaged';
import { ErrorText } from '@/shared/ui/porcelain/ErrorText';
import { ConfirmModal } from '@/shared/ui/porcelain/Modal';
import { Pager } from '@/shared/ui/porcelain/Pager';

export function TeamsPanel() {
  const { admin, people } = useGateways();
  const client = useQueryClient();
  const teams = useQuery(teamsQuery(people));
  const users = useQuery(adminUsersQuery(admin));
  const [editing, setEditing] = useState<Team | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Team | null>(null);
  const list = usePaged(teams.data ?? [], (team) => team.name);
  const refresh = () => client.invalidateQueries({ queryKey: queryKeys.teams() });
  const save = useMutation({
    mutationFn: async (input: { name: string; memberIds: string[] }) => {
      if (editing === 'new') await admin.createTeam(input);
      // `editing` is the team as it was when the form opened, so its version is checked.
      else if (editing !== null) await admin.updateTeam(editing, input);
    },
    onSuccess: async () => {
      setEditing(null);
      await refresh();
    },
    onError: async (error) => {
      // Their version is about to be shown, so what was typed against the old one closes.
      if (isStaleWrite(error)) setEditing(null);
      await refresh();
    },
  });
  const remove = useMutation({
    mutationFn: (team: Team) => admin.deleteTeam(team.id),
    onSuccess: async () => {
      setDeleting(null);
      await refresh();
    },
  });
  const namesOf = (team: Team) =>
    (users.data ?? [])
      .filter((user) => team.memberIds.includes(user.id))
      .map((user) => user.displayName)
      .join('، ');

  const edit = (team: Team | 'new') => {
    save.reset();
    setEditing(team);
  };

  return (
    <div className="stack">
      <div className="row-wrap">
        <input
          className="control control-small w-64"
          aria-label="Search teams"
          placeholder="Search teams…"
          dir="auto"
          value={list.search}
          onChange={(event) => list.setSearch(event.target.value)}
        />
        <button
          type="button"
          className="button button-small button-main push-end"
          onClick={() => edit('new')}
        >
          Create team
        </button>
      </div>
      {editing === null ? null : (
        <TeamForm
          key={editing === 'new' ? 'new' : editing.id}
          team={editing === 'new' ? null : editing}
          users={users.data ?? []}
          pending={save.isPending}
          onSave={(input) => save.mutate(input)}
          onCancel={() => setEditing(null)}
        />
      )}
      {isStaleWrite(save.error) ? (
        <p className="error-text" role="alert">
          Someone else changed this team. Their version is shown now; make your change again.
        </p>
      ) : (
        <ErrorText errors={[teams.error, users.error, save.error]} />
      )}
      {list.items.map((team) => (
        <div key={team.id} className="member">
          <span className="member-name">
            <bdi className="font-semibold">{team.name}</bdi>
            <span className="hint-text block">
              {team.memberIds.length} member{team.memberIds.length === 1 ? '' : 's'} ·{' '}
              <bdi>{namesOf(team)}</bdi>
            </span>
          </span>
          <button type="button" className="link-button" onClick={() => edit(team)}>
            Edit
          </button>
          <button
            type="button"
            className="link-button !text-[var(--danger)]"
            onClick={() => {
              remove.reset();
              setDeleting(team);
            }}
          >
            Delete
          </button>
        </div>
      ))}
      {teams.isSuccess && list.items.length === 0 ? <p className="empty">No teams found.</p> : null}
      <Pager page={list.page} totalPages={list.totalPages} onPage={list.setPage} />
      {deleting === null ? null : (
        <ConfirmModal
          title="Delete team?"
          confirmLabel="Delete team"
          pending={remove.isPending}
          error={remove.error?.message ?? null}
          onConfirm={() => remove.mutate(deleting)}
          onCancel={() => setDeleting(null)}
        >
          Members lose the access <bdi>{deleting.name}</bdi> gave them. Their accounts stay.
        </ConfirmModal>
      )}
    </div>
  );
}
