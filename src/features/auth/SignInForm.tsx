import { useMutation, useQuery } from '@tanstack/react-query';
import { type FormEvent, useState } from 'react';

import type { Session } from '@/entities/auth/authGateway';

import { useGateways } from '@/entities/gateways/gateways';
import { startExternalSignIn } from '@/features/auth/externalSignIn';
import { describeError } from '@/shared/api/errors';
import { queryKeys } from '@/shared/api/queryKeys';

export function SignInForm({ onSignedIn }: { onSignedIn: (session: Session) => void }) {
  const { auth } = useGateways();
  const [registering, setRegistering] = useState(false);
  const [values, setValues] = useState({ displayName: '', email: '', password: '' });
  const info = useQuery({
    queryKey: queryKeys.systemInfo(),
    queryFn: ({ signal }) => auth.systemInfo(signal),
  });
  const submit = useMutation({
    mutationFn: () =>
      registering
        ? auth.register(values)
        : auth.login({ email: values.email, password: values.password }),
    onSuccess: onSignedIn,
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
      {registering ? field('displayName', 'Name', 'text', 'name') : null}
      {field('email', 'Email', 'email', 'username')}
      {field('password', 'Password', 'password', registering ? 'new-password' : 'current-password')}
      {registering ? <p className="hint-text">At least 10 characters.</p> : null}
      <button type="submit" className="button button-main" disabled={submit.isPending}>
        {registering ? 'Create account' : 'Log in'}
      </button>
      {info.data?.auth.gitlabEnabled === true ? (
        <>
          <p className="divide">Or continue with</p>
          <a className="button" href={auth.gitlabUrl()} onClick={startExternalSignIn}>
            Login with GitLab
          </a>
        </>
      ) : null}
      <button
        type="button"
        className="link-button"
        onClick={() => {
          submit.reset();
          setRegistering(!registering);
        }}
      >
        {registering ? 'I already have an account' : 'Create an account'}
      </button>
    </form>
  );
}
