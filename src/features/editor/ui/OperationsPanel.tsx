import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import type { OperationDetail } from '@/features/docs/api/docsSchemas';

import { docsKeys, getDocsOverview, getOperationDetail } from '@/features/docs/api/docsApi';
import { MethodBadge } from '@/features/docs/ui/MethodBadge';
import { updateOperation } from '@/features/editor/api/editorApi';
import { WriteError } from '@/features/editor/ui/WriteError';
import { describeError } from '@/shared/api/errors';
import { cn } from '@/shared/lib/cn';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Field } from '@/shared/ui/field';
import { Input } from '@/shared/ui/input';
import { Skeleton } from '@/shared/ui/skeleton';
import { Textarea } from '@/shared/ui/textarea';

interface Selection {
  method: string;
  path: string;
}

interface OperationsPanelProps {
  projectId: string;
  etag: string;
  onSaved: () => Promise<void>;
}

export function OperationsPanel({ projectId, etag, onSaved }: OperationsPanelProps) {
  const [selected, setSelected] = useState<Selection | null>(null);
  const overview = useQuery({
    queryKey: docsKeys.overview(projectId),
    queryFn: ({ signal }) => getDocsOverview(projectId, signal),
  });

  if (overview.isError) return <Alert tone="danger">{describeError(overview.error)}</Alert>;
  if (overview.data === undefined) return <Skeleton className="h-64 rounded-2xl" />;

  return (
    <div className="grid gap-5 lg:grid-cols-[20rem_minmax(0,1fr)]">
      <nav aria-label="Operations to edit" className="max-h-[65vh] space-y-4 overflow-y-auto pr-1">
        {overview.data.groups.map((group) => (
          <section key={group.name}>
            <h3 className="mb-1 px-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {group.name}
            </h3>
            <ul>
              {group.operations.map((operation) => {
                const isActive =
                  selected?.method === operation.method && selected.path === operation.path;
                return (
                  <li key={`${operation.method}:${operation.path}`}>
                    <button
                      type="button"
                      aria-current={isActive ? 'true' : undefined}
                      onClick={() =>
                        setSelected({ method: operation.method, path: operation.path })
                      }
                      className={cn(
                        'flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm',
                        isActive ? 'bg-accent text-accent-foreground' : 'hover:bg-muted',
                      )}
                    >
                      <MethodBadge method={operation.method} />
                      <span className="truncate font-mono text-xs">{operation.path}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </nav>
      {selected === null ? (
        <p className="text-muted-foreground">
          Choose an operation to edit its summary, description, tags, and status.
        </p>
      ) : (
        <OperationEditor
          key={`${selected.method}:${selected.path}`}
          projectId={projectId}
          etag={etag}
          selection={selected}
          onSaved={onSaved}
        />
      )}
    </div>
  );
}

interface FormValues {
  summary: string;
  description: string;
  tags: string;
  deprecated: boolean;
}

const schema = z.object({
  summary: z.string().max(300, 'Keep the summary under 300 characters.'),
  description: z.string(),
  tags: z.string(),
  deprecated: z.boolean(),
});

function OperationEditor({
  projectId,
  etag,
  selection,
  onSaved,
}: OperationsPanelProps & { selection: Selection }) {
  const detail = useQuery({
    queryKey: docsKeys.operation(projectId, selection.method, selection.path),
    queryFn: ({ signal }) =>
      getOperationDetail(projectId, selection.method, selection.path, signal),
  });

  if (detail.isError) return <Alert tone="danger">{describeError(detail.error)}</Alert>;
  if (detail.data === undefined) return <Skeleton className="h-64 rounded-2xl" />;
  return (
    <OperationForm
      projectId={projectId}
      etag={etag}
      selection={selection}
      detail={detail.data}
      onSaved={onSaved}
    />
  );
}

function OperationForm({
  projectId,
  etag,
  selection,
  detail,
  onSaved,
}: OperationsPanelProps & { selection: Selection; detail: OperationDetail }) {
  const latest: FormValues = {
    summary: detail.summary ?? '',
    description: detail.description ?? '',
    tags: detail.tags.join(', '),
    deprecated: detail.deprecated,
  };
  // Follows the server, but never overwrites a field the user has edited.
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    values: latest,
    resetOptions: { keepDirtyValues: true },
  });
  const save = useMutation({
    mutationFn: (values: FormValues) =>
      updateOperation(projectId, etag, selection.method, selection.path, {
        summary: values.summary,
        description: values.description,
        tags: values.tags
          .split(',')
          .map((tag) => tag.trim())
          .filter((tag) => tag.length > 0),
        deprecated: values.deprecated,
      }),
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
      <div className="flex items-center gap-3">
        <MethodBadge method={selection.method} />
        <code className="break-all font-semibold">{selection.path}</code>
      </div>
      <Field id="op-summary" label="Summary" error={errors.summary?.message}>
        <Input
          id="op-summary"
          dir="auto"
          aria-invalid={errors.summary !== undefined}
          {...form.register('summary')}
        />
      </Field>
      <Field id="op-description" label="Description">
        <Textarea id="op-description" dir="auto" rows={5} {...form.register('description')} />
      </Field>
      <Field id="op-tags" label="Tags" hint="Separate tags with commas.">
        <Input id="op-tags" dir="auto" {...form.register('tags')} />
      </Field>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" {...form.register('deprecated')} />
        Mark as deprecated
      </label>
      <WriteError
        error={save.error}
        onLoadLatest={() => {
          form.reset(latest, { keepDirtyValues: false });
          save.reset();
        }}
      />
      {save.isSuccess ? <Alert tone="success">Saved as a new revision.</Alert> : null}
      <Button type="submit" disabled={save.isPending}>
        {save.isPending ? 'Saving…' : 'Save operation'}
      </Button>
    </form>
  );
}
