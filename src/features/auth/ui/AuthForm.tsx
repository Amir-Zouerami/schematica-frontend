import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { type ReactNode, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import type { TokenResponse } from '@/features/auth/api/authSchemas';

import { login, register } from '@/features/auth/api/authApi';
import { describeError } from '@/shared/api/errors';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Field } from '@/shared/ui/field';
import { Input } from '@/shared/ui/input';

const signInSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.'),
  password: z.string().min(1, 'Enter your password.'),
});

const registerSchema = z.object({
  displayName: z.string().trim().min(1, 'Enter your name.').max(120),
  email: z.string().trim().email('Enter a valid email address.'),
  password: z.string().min(10, 'Use at least 10 characters.'),
});

type SignInValues = z.infer<typeof signInSchema>;
type RegisterValues = z.infer<typeof registerSchema>;

interface AuthFormProps {
  onAuthenticated: (session: TokenResponse) => void;
}

export function AuthForm({ onAuthenticated }: AuthFormProps) {
  const [registering, setRegistering] = useState(false);

  return (
    <div className="space-y-2">
      {registering ? (
        <RegisterForm onAuthenticated={onAuthenticated} />
      ) : (
        <SignInForm onAuthenticated={onAuthenticated} />
      )}
      <Button
        type="button"
        variant="link"
        className="w-full"
        onClick={() => setRegistering(!registering)}
      >
        {registering ? 'I already have an account' : 'Create an account'}
      </Button>
    </div>
  );
}

function SignInForm({ onAuthenticated }: AuthFormProps) {
  const form = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: '', password: '' },
  });
  const submit = useMutation({ mutationFn: login, onSuccess: onAuthenticated });
  const { errors } = form.formState;

  return (
    <FormShell
      submitLabel="Sign in"
      pending={submit.isPending}
      error={submit.isError ? describeError(submit.error) : null}
      onSubmit={form.handleSubmit((values) => submit.mutate(values))}
    >
      <Field id="email" label="Email" error={errors.email?.message}>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          aria-invalid={errors.email !== undefined}
          {...form.register('email')}
        />
      </Field>
      <Field id="password" label="Password" error={errors.password?.message}>
        <Input
          id="password"
          type="password"
          autoComplete="current-password"
          aria-invalid={errors.password !== undefined}
          {...form.register('password')}
        />
      </Field>
    </FormShell>
  );
}

function RegisterForm({ onAuthenticated }: AuthFormProps) {
  const form = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { displayName: '', email: '', password: '' },
  });
  const submit = useMutation({ mutationFn: register, onSuccess: onAuthenticated });
  const { errors } = form.formState;

  return (
    <FormShell
      submitLabel="Create account"
      pending={submit.isPending}
      error={submit.isError ? describeError(submit.error) : null}
      onSubmit={form.handleSubmit((values) => submit.mutate(values))}
    >
      <Field id="displayName" label="Name" error={errors.displayName?.message}>
        <Input
          id="displayName"
          dir="auto"
          autoComplete="name"
          aria-invalid={errors.displayName !== undefined}
          {...form.register('displayName')}
        />
      </Field>
      <Field id="email" label="Email" error={errors.email?.message}>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          aria-invalid={errors.email !== undefined}
          {...form.register('email')}
        />
      </Field>
      <Field
        id="password"
        label="Password"
        error={errors.password?.message}
        hint="At least 10 characters."
      >
        <Input
          id="password"
          type="password"
          autoComplete="new-password"
          aria-invalid={errors.password !== undefined}
          {...form.register('password')}
        />
      </Field>
    </FormShell>
  );
}

interface FormShellProps {
  children: ReactNode;
  submitLabel: string;
  pending: boolean;
  error: string | null;
  onSubmit: () => Promise<void>;
}

function FormShell({ children, submitLabel, pending, error, onSubmit }: FormShellProps) {
  return (
    <form
      className="space-y-4"
      noValidate
      onSubmit={(event) => void (event.preventDefault(), onSubmit())}
    >
      {children}
      {error !== null ? <Alert tone="danger">{error}</Alert> : null}
      <Button className="w-full" type="submit" disabled={pending}>
        {pending ? 'Please wait…' : submitLabel}
      </Button>
    </form>
  );
}
