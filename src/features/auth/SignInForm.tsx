import { useMutation, useQuery } from '@tanstack/react-query';
import { type FormEvent, useState } from 'react';

import type { Session } from '@/entities/auth/authGateway';

import { useGateways } from '@/entities/gateways/gateways';
import { startExternalSignIn } from '@/features/auth/externalSignIn';
import { describeError } from '@/shared/api/errors';
import { queryKeys } from '@/shared/api/queryKeys';

export function SignInForm({ onSignedIn }: { onSignedIn: (session: Session) => void }) {
  const { auth } = useGateways();
  const [wantsAccount, setWantsAccount] = useState(false);
  const [values, setValues] = useState({ displayName: '', email: '', password: '' });
  const info = useQuery({
    queryKey: queryKeys.systemInfo(),
    queryFn: ({ signal }) => auth.systemInfo(signal),
  });
  // Asked afresh each time: an administrator may just have opened or closed registration.
  const signUp = useQuery({
    queryKey: queryKeys.signUpOptions(),
    queryFn: ({ signal }) => auth.signUpOptions(signal),
    staleTime: 0,
  });
  const firstAccount = signUp.data?.firstAccount === true;
  const open = signUp.data?.password === true;
  // With no account yet there is nothing to log in to; once closed there is nothing to create.
  const registering = firstAccount || (open && wantsAccount);
  const submit = useMutation({
    mutationFn: () =>
      registering
        ? auth.register(values)
        : auth.login({ email: values.email, password: values.password }),
    onSuccess: onSignedIn,
    onError: () => signUp.refetch(),
  });

  const field = (name: keyof typeof values, label: string, type: string, autoComplete: string) => (
    <label className="labelled">
      {label}
      <input
        className="control"
        type={type}
        autoComplete={autoComplete}
        dir="auto"
        required
        minLength={name === 'password' && registering ? 10 : undefined}
        value={values[name]}
        onChange={(event) => setValues({ ...values, [name]: event.target.value })}
      />
    </label>
  );

  const send = (event: FormEvent) => {
    event.preventDefault();
    submit.mutate();
  };

  return (
    <form className="flex flex-col gap-3" onSubmit={send}>
      {submit.isError ? (
        <p className="error-text" role="alert">
          {describeError(submit.error)}
        </p>
      ) : null}
      {firstAccount ? <p className="font-semibold">Create the administrator account</p> : null}
      {registering ? field('displayName', 'Name', 'text', 'name') : null}
      {field('email', 'Email', 'email', 'username')}
      {field('password', 'Password', 'password', registering ? 'new-password' : 'current-password')}
      {registering ? <p className="hint-text">At least 10 characters.</p> : null}
      <button type="submit" className="button button-main" disabled={submit.isPending}>
        {registering ? 'Create account' : 'Log in'}
      </button>
      {info.data?.auth.gitlabEnabled === true && !firstAccount ? (
        <>
          <p className="divide">Or continue with</p>
          <a className="button" href={auth.gitlabUrl()} onClick={startExternalSignIn}>
            Login with GitLab
          </a>
        </>
      ) : null}
      {open && !firstAccount ? (
        <button
          type="button"
          className="link-button"
          onClick={() => {
            submit.reset();
            setWantsAccount(!registering);
          }}
        >
          {registering ? 'I already have an account' : 'Create an account'}
        </button>
      ) : null}
    </form>
  );
}
