import { useMutation } from '@tanstack/react-query';
import { type FormEvent, useState } from 'react';

import type { SystemRole, User } from '@/entities/auth/authGateway';

import { useGateways } from '@/entities/gateways/gateways';
import { ErrorText } from '@/shared/ui/porcelain/ErrorText';
import { toast } from '@/shared/ui/porcelain/toast';

const roles: readonly SystemRole[] = ['member', 'admin', 'guest'];

interface UserFormProps {
  /** Null creates an account. */
  user: User | null;
  /** Administrators cannot change their own role. */
  isSelf: boolean;
  onSaved: () => Promise<void>;
  onCancel: () => void;
}

export function UserForm({ user, isSelf, onSaved, onCancel }: UserFormProps) {
  const { admin } = useGateways();
  const [displayName, setDisplayName] = useState(user?.displayName ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [password, setPassword] = useState('');
  const [systemRole, setSystemRole] = useState<SystemRole>(user?.systemRole ?? 'member');
  const save = useMutation({
    mutationFn: async () => {
      if (user === null) {
        await admin.createUser({ email: email.trim(), displayName, password, systemRole });
        return;
      }
      // Only what was changed here, so another administrator's change is not put back.
      const change = {
        ...(displayName === user.displayName ? {} : { displayName }),
        ...(isSelf || systemRole === user.systemRole ? {} : { systemRole }),
      };
      if (Object.keys(change).length > 0) await admin.updateUser(user.id, change);
      if (password !== '') await admin.resetPassword(user.id, password);
    },
    onSuccess: async () => {
      toast(user === null ? 'Account created' : 'Account updated');
      await onSaved();
    },
  });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    save.mutate();
  };

  return (
    <form className="inline-form" onSubmit={submit}>
      <div className="form-grid">
        <label className="labelled">
          Name
          <input
            className="control"
            dir="auto"
            required
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
          />
        </label>
        <label className="labelled">
          Email
          <input
            className="control"
            type="email"
            dir="ltr"
            required
            disabled={user !== null}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>
        <label className="labelled">
          {user === null ? 'Password' : 'New password'}
          <input
            className="control"
            type="password"
            autoComplete="new-password"
            minLength={10}
            required={user === null}
            placeholder={user === null ? 'At least 10 characters' : 'Leave empty to keep it'}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </label>
        <label className="labelled">
          Role
          <select
            className="control"
            disabled={isSelf}
            value={systemRole}
            onChange={(event) =>
              setSystemRole(roles.find((role) => role === event.target.value) ?? systemRole)
            }
          >
            {roles.map((role) => (
              <option key={role} value={role}>
                {role}
              </option>
            ))}
          </select>
        </label>
      </div>
      <ErrorText errors={[save.error]} />
      <div className="row-wrap justify-end">
        <button type="button" className="button button-small" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="button button-small button-main" disabled={save.isPending}>
          {user === null ? 'Create account' : 'Save account'}
        </button>
      </div>
    </form>
  );
}
