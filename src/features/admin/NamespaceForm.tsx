import { type FormEvent, useState } from 'react';

import type { ProjectRole } from '@/entities/access/accessGateway';
import type { User } from '@/entities/auth/authGateway';
import type { NamespaceAccess, NamespaceInput } from '@/entities/namespace/namespaceGateway';
import type { Team } from '@/entities/people/peopleGateway';

import { GrantList } from '@/features/access/GrantList';
import { RoleSelect } from '@/features/access/RoleSelect';

interface NamespaceFormProps {
  namespace: NamespaceAccess | null;
  users: readonly User[];
  teams: readonly Team[];
  pending: boolean;
  onSave: (input: NamespaceInput) => void;
  onCancel: () => void;
}

export function NamespaceForm({
  namespace,
  users,
  teams,
  pending,
  onSave,
  onCancel,
}: NamespaceFormProps) {
  const [name, setName] = useState(namespace?.name ?? '');
  const [description, setDescription] = useState(namespace?.description ?? '');
  const [openCreation, setOpenCreation] = useState(namespace?.openCreation ?? false);
  const [members, setMembers] = useState(namespace?.members ?? []);
  const [grants, setGrants] = useState(namespace?.teams ?? []);

  const userName = (userId: string) =>
    users.find((user) => user.id === userId)?.displayName ?? 'Unknown account';
  const teamName = (teamId: string) =>
    teams.find((team) => team.id === teamId)?.name ?? 'Unknown team';

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSave({ name: name.trim(), description, openCreation, members, teams: grants });
  };

  return (
    <form className="inline-form" onSubmit={submit}>
      <label className="labelled">
        Namespace name
        <input
          className="control"
          dir="auto"
          required
          maxLength={80}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      </label>
      <label className="labelled">
        Description
        <input
          className="control"
          dir="auto"
          maxLength={500}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
        />
      </label>
      <label className="check">
        <input
          type="checkbox"
          checked={openCreation}
          onChange={(event) => setOpenCreation(event.target.checked)}
        />
        Everyone may create projects here, not only people with an editor or owner role
      </label>
      <GrantList
        title="People"
        hint="Given a role on every project in this namespace."
        addLabel="Add a person…"
        disabled={false}
        options={users
          .filter((user) => user.status === 'active' && !members.some((m) => m.userId === user.id))
          .map((user) => ({ id: user.id, label: `${user.displayName} · ${user.email}` }))}
        rows={members.map((member) => ({
          id: member.userId,
          label: userName(member.userId),
          content: <bdi>{userName(member.userId)}</bdi>,
          control: (
            <RoleSelect
              label={`Role of ${userName(member.userId)}`}
              value={member.role}
              onChange={(role: ProjectRole) =>
                setMembers(members.map((m) => (m.userId === member.userId ? { ...m, role } : m)))
              }
            />
          ),
        }))}
        onAdd={(userId) => setMembers([...members, { userId, role: 'viewer' }])}
        onRemove={(id) => setMembers(members.filter((member) => member.userId !== id))}
      />
      <GrantList
        title="Teams"
        hint="Everyone in a team gets its role on every project in this namespace."
        addLabel="Add a team…"
        disabled={false}
        options={teams
          .filter((team) => !grants.some((grant) => grant.teamId === team.id))
          .map((team) => ({ id: team.id, label: team.name }))}
        rows={grants.map((grant) => ({
          id: grant.teamId,
          label: teamName(grant.teamId),
          content: <bdi>{teamName(grant.teamId)}</bdi>,
          control: (
            <RoleSelect
              label={`Role of ${teamName(grant.teamId)}`}
              value={grant.role}
              onChange={(role: ProjectRole) =>
                setGrants(grants.map((g) => (g.teamId === grant.teamId ? { ...g, role } : g)))
              }
            />
          ),
        }))}
        onAdd={(teamId) => setGrants([...grants, { teamId, role: 'viewer' }])}
        onRemove={(id) => setGrants(grants.filter((grant) => grant.teamId !== id))}
      />
      <div className="row-wrap justify-end">
        <button type="button" className="button button-small" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="button button-small button-main" disabled={pending}>
          {namespace === null ? 'Create namespace' : 'Save namespace'}
        </button>
      </div>
    </form>
  );
}
