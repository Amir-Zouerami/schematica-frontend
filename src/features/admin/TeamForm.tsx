import { type FormEvent, useState } from 'react';

import type { User } from '@/entities/auth/authGateway';
import type { Team } from '@/entities/people/peopleGateway';

interface TeamFormProps {
  team: Team | null;
  users: readonly User[];
  pending: boolean;
  onSave: (input: { name: string; memberIds: string[] }) => void;
  onCancel: () => void;
}

export function TeamForm({ team, users, pending, onSave, onCancel }: TeamFormProps) {
  const [name, setName] = useState(team?.name ?? '');
  const [members, setMembers] = useState<ReadonlySet<string>>(new Set(team?.memberIds));
  const toggle = (userId: string) => {
    const next = new Set(members);
    if (!next.delete(userId)) next.add(userId);
    setMembers(next);
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSave({ name: name.trim(), memberIds: [...members] });
  };

  return (
    <form className="inline-form" onSubmit={submit}>
      <label className="labelled">
        Team name
        <input
          className="control"
          dir="auto"
          required
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      </label>
      <fieldset>
        <legend className="section-title">Members</legend>
        <div className="form-grid max-h-48 overflow-auto">
          {users.map((user) => (
            <label key={user.id} className="check">
              <input
                type="checkbox"
                checked={members.has(user.id)}
                onChange={() => toggle(user.id)}
              />
              <bdi>{user.displayName}</bdi>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="row-wrap justify-end">
        <button type="button" className="button button-small" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="button button-small button-main" disabled={pending}>
          {team === null ? 'Create team' : 'Save team'}
        </button>
      </div>
    </form>
  );
}
