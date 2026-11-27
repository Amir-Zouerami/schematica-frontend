import { useMutation } from '@tanstack/react-query';
import { type FormEvent, useState } from 'react';

import { useGateways } from '@/entities/gateways/gateways';
import { ErrorText } from '@/shared/ui/porcelain/ErrorText';
import { Modal } from '@/shared/ui/porcelain/Modal';
import { toast } from '@/shared/ui/porcelain/toast';

const empty = { currentPassword: '', newPassword: '', confirmation: '' };
const fields = [
  ['currentPassword', 'Current password', 'current-password'],
  ['newPassword', 'New password', 'new-password'],
  ['confirmation', 'Confirm new password', 'new-password'],
] as const;

export function PasswordModal(props: { onChanged: () => void; onClose: () => void }) {
  const { auth } = useGateways();
  const [values, setValues] = useState(empty);
  const change = useMutation({
    mutationFn: () => {
      if (values.newPassword.length < 10) throw new Error('Use at least 10 characters.');
      if (values.newPassword !== values.confirmation) {
        throw new Error('The new passwords do not match.');
      }
      if (values.newPassword === values.currentPassword) {
        throw new Error('The new password cannot be the same as the current one.');
      }
      return auth.changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
    },
    onSuccess: () => {
      toast('Password changed. Sign in again.');
      props.onChanged();
    },
  });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    change.mutate();
  };

  return (
    <Modal title="Change password" onClose={props.onClose}>
      <form onSubmit={submit}>
        <div className="modal-body stack">
          <p className="hint-text">
            At least 10 characters. This signs you out everywhere and revokes your API tokens.
          </p>
          {fields.map(([name, label, autoComplete]) => (
            <label key={name} className="labelled">
              {label}
              <input
                className="control"
                type="password"
                autoComplete={autoComplete}
                value={values[name]}
                onChange={(event) => setValues({ ...values, [name]: event.target.value })}
              />
            </label>
          ))}
          <ErrorText errors={[change.error]} />
        </div>
        <footer className="modal-foot justify-end">
          <button type="button" className="button" onClick={props.onClose}>
            Cancel
          </button>
          <button type="submit" className="button button-main" disabled={change.isPending}>
            Change password
          </button>
        </footer>
      </form>
    </Modal>
  );
}
