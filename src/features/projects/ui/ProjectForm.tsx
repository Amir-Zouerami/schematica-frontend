import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';

import type { ProjectInput } from '@/features/projects/api/projectApi';

import { lintPolicySchema, type Project } from '@/features/projects/api/projectSchemas';
import { lintPolicyOptions } from '@/features/projects/ui/lintPolicyCopy';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Field } from '@/shared/ui/field';
import { Input } from '@/shared/ui/input';
import { Select } from '@/shared/ui/select';
import { Textarea } from '@/shared/ui/textarea';

const projectFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Give the project a name.')
    .max(120, 'Keep the name under 120 characters.'),
  description: z.string().max(2000, 'Keep the description under 2000 characters.'),
  lintPolicy: lintPolicySchema,
});

interface ProjectFormProps {
  project?: Project;
  submitLabel: string;
  pending: boolean;
  error: string | null;
  onSubmit: (input: ProjectInput) => void;
}

export function ProjectForm({ project, submitLabel, pending, error, onSubmit }: ProjectFormProps) {
  const form = useForm<ProjectInput>({
    resolver: zodResolver(projectFormSchema),
    defaultValues: {
      name: project?.name ?? '',
      description: project?.description ?? '',
      lintPolicy: project?.validation.lintPolicy ?? 'warn',
    },
  });
  const { errors } = form.formState;
  const policy = useWatch({ control: form.control, name: 'lintPolicy' });
  const selected = lintPolicyOptions.find((option) => option.value === policy);

  return (
    <form
      className="space-y-4"
      noValidate
      onSubmit={(event) => void (event.preventDefault(), form.handleSubmit(onSubmit)())}
    >
      <Field id="project-name" label="Name" error={errors.name?.message}>
        <Input
          id="project-name"
          dir="auto"
          aria-invalid={errors.name !== undefined}
          {...form.register('name')}
        />
      </Field>
      <Field id="project-description" label="Description" error={errors.description?.message}>
        <Textarea id="project-description" dir="auto" rows={3} {...form.register('description')} />
      </Field>
      <Field id="project-lint" label="Validation of imported files" hint={selected?.description}>
        <Select id="project-lint" {...form.register('lintPolicy')}>
          {lintPolicyOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
      </Field>
      {error !== null ? <Alert tone="danger">{error}</Alert> : null}
      <Button type="submit" disabled={pending}>
        {pending ? 'Saving…' : submitLabel}
      </Button>
    </form>
  );
}
