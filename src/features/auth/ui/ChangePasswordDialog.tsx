import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { changePassword, type ChangePasswordInput } from '@/features/auth/api/authApi';
import { describeError } from '@/shared/api/errors';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/shared/ui/dialog';
import { Field } from '@/shared/ui/field';
import { Input } from '@/shared/ui/input';

const schema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password.'),
    newPassword: z.string().min(10, 'Use at least 10 characters.').max(256),
    confirmation: z.string(),
  })
  .refine((values) => values.newPassword === values.confirmation, {
    path: ['confirmation'],
    message: 'The passwords do not match.',
  });
type FormValues = z.infer<typeof schema>;

const fields = [
  { name: 'currentPassword', label: 'Current password', autoComplete: 'current-password' },
  { name: 'newPassword', label: 'New password', autoComplete: 'new-password' },
  { name: 'confirmation', label: 'Repeat new password', autoComplete: 'new-password' },
] as const;

interface ChangePasswordDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Called once the password has changed and the current session is therefore gone. */
  onChanged: () => void;
}

export function ChangePasswordDialog({ open, onOpenChange, onChanged }: ChangePasswordDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Change password</DialogTitle>
          <DialogDescription>
            This signs you out everywhere and revokes your API tokens.
          </DialogDescription>
        </DialogHeader>
        <ChangePasswordForm onChanged={onChanged} />
      </DialogContent>
    </Dialog>
  );
}

function ChangePasswordForm({ onChanged }: { onChanged: () => void }) {
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { currentPassword: '', newPassword: '', confirmation: '' },
  });
  const change = useMutation({
    mutationFn: (input: ChangePasswordInput) => changePassword(input),
    onSuccess: onChanged,
  });
  const { errors } = form.formState;

  return (
    <form
      className="space-y-4"
      noValidate
      onSubmit={(event) =>
        void (event.preventDefault(),
        form.handleSubmit(({ currentPassword, newPassword }) =>
          change.mutate({ currentPassword, newPassword }),
        )())
      }
    >
      {fields.map(({ name, label, autoComplete }) => (
        <Field key={name} id={name} label={label} error={errors[name]?.message}>
          <Input
            id={name}
            type="password"
            autoComplete={autoComplete}
            aria-invalid={errors[name] !== undefined}
            {...form.register(name)}
          />
        </Field>
      ))}
      {change.isError ? <Alert tone="danger">{describeError(change.error)}</Alert> : null}
      <Button type="submit" disabled={change.isPending}>
        {change.isPending ? 'Changing…' : 'Change password'}
      </Button>
    </form>
  );
}
