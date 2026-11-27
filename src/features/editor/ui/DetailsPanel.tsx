import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { editorKeys, getInfo, type InfoInput, updateInfo } from '@/features/editor/api/editorApi';
import { WriteError } from '@/features/editor/ui/WriteError';
import { describeError } from '@/shared/api/errors';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Field } from '@/shared/ui/field';
import { Input } from '@/shared/ui/input';
import { Skeleton } from '@/shared/ui/skeleton';
import { Textarea } from '@/shared/ui/textarea';

const schema = z.object({
  title: z.string().trim().min(1, 'A document needs a title.'),
  version: z.string().trim().min(1, 'A document needs a version.'),
  description: z.string(),
});

interface DetailsPanelProps {
  projectId: string;
  etag: string;
  onSaved: () => Promise<void>;
}

export function DetailsPanel({ projectId, etag, onSaved }: DetailsPanelProps) {
  const info = useQuery({
    queryKey: editorKeys.metadata(projectId),
    queryFn: ({ signal }) => getInfo(projectId, signal),
  });

  if (info.isError) return <Alert tone="danger">{describeError(info.error)}</Alert>;
  if (info.data === undefined) return <Skeleton className="h-64 rounded-2xl" />;

  const { title, version, description } = info.data.info;
  return (
    <DetailsForm
      projectId={projectId}
      etag={etag}
      latest={{ title, version, description: description ?? '' }}
      onSaved={onSaved}
    />
  );
}

function DetailsForm({
  projectId,
  etag,
  latest,
  onSaved,
}: DetailsPanelProps & { latest: InfoInput }) {
  // Follows the server, but never overwrites a field the user has edited.
  const form = useForm<InfoInput>({
    resolver: zodResolver(schema),
    values: latest,
    resetOptions: { keepDirtyValues: true },
  });
  const save = useMutation({
    mutationFn: (input: InfoInput) => updateInfo(projectId, etag, input),
    onSuccess: onSaved,
    onError: onSaved,
  });
  const { errors } = form.formState;

  return (
    <form
      className="max-w-2xl space-y-4"
      noValidate
      onSubmit={(event) =>
        void (event.preventDefault(), form.handleSubmit((values) => save.mutate(values))())
      }
    >
      <Field id="info-title" label="Title" error={errors.title?.message}>
        <Input
          id="info-title"
          dir="auto"
          aria-invalid={errors.title !== undefined}
          {...form.register('title')}
        />
      </Field>
      <Field id="info-version" label="Version" error={errors.version?.message}>
        <Input
          id="info-version"
          aria-invalid={errors.version !== undefined}
          {...form.register('version')}
        />
      </Field>
      <Field id="info-description" label="Description" hint="Markdown is supported.">
        <Textarea id="info-description" dir="auto" rows={6} {...form.register('description')} />
      </Field>
      <WriteError
        error={save.error}
        onLoadLatest={() => {
          form.reset(latest, { keepDirtyValues: false });
          save.reset();
        }}
      />
      {save.isSuccess ? <Alert tone="success">Saved as a new revision.</Alert> : null}
      <Button type="submit" disabled={save.isPending}>
        {save.isPending ? 'Saving…' : 'Save details'}
      </Button>
    </form>
  );
}
