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
    <div>
      <label className="check">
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
        {label}
      </label>
      <p className="hint-text">{hint}</p>
    </div>
  );

  return (
    <div className="stack">
      {option(
        'password',
        'Anyone can create an account with an email and a password',
        'Off: only administrators create accounts, under Users.',
      )}
      {info.data?.auth.gitlabEnabled === true
        ? option(
            'external',
            'New people can join by signing in with GitLab',
            'They start as guests. People who already have a GitLab account here can always sign in.',
          )
        : null}
      <ErrorText errors={[settings.error, save.error]} />
    </div>
  );
}
