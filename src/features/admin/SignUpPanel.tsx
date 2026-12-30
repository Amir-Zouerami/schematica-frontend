import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import type { SignUpSettings } from '@/entities/administration/adminGateway';

import { useGateways } from '@/entities/gateways/gateways';
import { queryKeys } from '@/shared/api/queryKeys';
import { ErrorText } from '@/shared/ui/porcelain/ErrorText';
import { toast } from '@/shared/ui/porcelain/toast';

/** Who may create their own account. Each switch is saved as soon as it is changed. */
export function SignUpPanel() {
  const { admin, auth } = useGateways();
  const client = useQueryClient();
  const settings = useQuery({
    queryKey: queryKeys.admin.signUpSettings(),
    queryFn: ({ signal }) => admin.signUpSettings(signal),
  });
  const info = useQuery({
    queryKey: queryKeys.systemInfo(),
    queryFn: ({ signal }) => auth.systemInfo(signal),
  });
  // Held here, not read from the mutation, so a click shows in the same render.
  const [chosen, setChosen] = useState<Partial<SignUpSettings>>({});
  const save = useMutation({
    mutationFn: (changes: Partial<SignUpSettings>) => admin.updateSignUpSettings(changes),
    onSuccess: (saved) => {
      client.setQueryData(queryKeys.admin.signUpSettings(), saved);
      toast('Saved');
    },
    // A refused change falls back to what the server holds.
    onSettled: () => setChosen({}),
  });

  const shown = { ...settings.data, ...chosen };

  const option = (name: keyof SignUpSettings, label: string, hint: string) => (
    <div className="admin-setting-row">
      <div>
        <div className="admin-setting-title">{label}</div>
        <div className="admin-setting-desc">{hint}</div>
      </div>
      <label className="admin-switch" aria-label={label}>
        <input
          type="checkbox"
          checked={shown[name] === true}
          disabled={settings.data === undefined || save.isPending}
          onChange={(event) => {
            const change = { [name]: event.target.checked };
            setChosen(change);
            save.mutate(change);
          }}
        />
        <span className="admin-switch-track" />
      </label>
    </div>
  );

  return (
    <>
      <div className="admin-page-head">
        <div>
          <h1>Sign-up & access</h1>
          <p>Decide who may create an account on this instance. Changes save immediately.</p>
        </div>
      </div>

      <ErrorText errors={[settings.error, save.error]} />

      <div className="admin-card overflow-hidden">
        {option(
          'password',
          'Email & password registration',
          'Anyone can create an account with an email address and a password. When off, only administrators create accounts under Users.',
        )}
        {info.data?.auth.gitlabEnabled === true
          ? option(
              'external',
              'New accounts via GitLab sign-in',
              'They start as guests. People who already have a GitLab account here can always sign in.',
            )
          : null}
      </div>
    </>
  );
}
