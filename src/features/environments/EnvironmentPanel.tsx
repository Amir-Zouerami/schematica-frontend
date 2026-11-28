import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useState } from 'react';

import type {
  Environment,
  EnvironmentInput,
  Variable,
  VariableInput,
} from '@/entities/environment/environmentGateway';

import { useGateways } from '@/entities/gateways/gateways';
import { parseEnvFile } from '@/features/environments/envFile';
import { type VariableDraft, VariableForm } from '@/features/environments/VariableForm';
import { keep, mergeEntries, withVariables } from '@/features/environments/variables';
import { isStaleWrite } from '@/shared/api/errors';
import { queryKeys } from '@/shared/api/queryKeys';
import { ErrorText } from '@/shared/ui/porcelain/ErrorText';
import { ConfirmModal } from '@/shared/ui/porcelain/Modal';
import { copyText, toast } from '@/shared/ui/porcelain/toast';

interface EnvironmentPanelProps {
  projectId: string;
  environment: Environment;
  onDeleted: () => void;
}

/** One environment's variables. Every change is written against the version on screen. */
export function EnvironmentPanel({ projectId, environment, onDeleted }: EnvironmentPanelProps) {
  const { environments } = useGateways();
  const client = useQueryClient();
  const [search, setSearch] = useState('');
  // Each change in progress remembers the version it started from, and is written against that one.
  const [editing, setEditing] = useState<{ variable: Variable | null; base: Environment } | null>(
    null,
  );
  const [importing, setImporting] = useState<string | null>(null);
  const [renaming, setRenaming] = useState<{ name: string; base: Environment } | null>(null);
  const [shown, setShown] = useState<ReadonlyMap<string, string>>(new Map());
  const [deleting, setDeleting] = useState<{ environment: Environment } | Variable | null>(null);
  const refresh = () => client.invalidateQueries({ queryKey: queryKeys.environments(projectId) });

  const write = useMutation({
    mutationFn: ({ base, input }: { base: Environment; input: EnvironmentInput }) =>
      environments.update(projectId, base, input),
    onSuccess: async () => {
      setEditing(null);
      setImporting(null);
      setRenaming(null);
      setDeleting(null);
      setShown(new Map());
      await refresh();
    },
    onError: async (error) => {
      // Their version is about to be shown, so what was being typed against the old one closes.
      if (isStaleWrite(error)) {
        setEditing(null);
        setRenaming(null);
        setDeleting(null);
      }
      await refresh();
    },
  });
  const remove = useMutation({
    mutationFn: (base: Environment) => environments.remove(projectId, base),
    onSuccess: async () => {
      setDeleting(null);
      onDeleted();
      await refresh();
    },
    onError: refresh,
  });
  const read = useMutation({
    mutationFn: async (variable: Variable) =>
      variable.value ?? (await environments.reveal(projectId, environment.id, variable.key)),
  });

  /** Null when it could not be read; `read.error` says why. */
  const valueOf = (variable: Variable) => read.mutateAsync(variable).catch(() => null);

  const toggle = async (variable: Variable) => {
    const next = new Map(shown);
    if (!next.delete(variable.key)) {
      const value = await valueOf(variable);
      if (value === null) return;
      next.set(variable.key, value);
    }
    setShown(next);
  };

  const copy = async (variable: Variable) => {
    const value = await valueOf(variable);
    if (value !== null) await copyText(value);
  };

  const saveVariable = async (draft: VariableDraft) => {
    if (editing === null) return;
    const { variable: original, base } = editing;
    const others = base.variables.filter((variable) => variable.key !== original?.key);
    if (others.some((variable) => variable.key === draft.key)) {
      toast('This key already exists');
      return;
    }
    const next: VariableInput = {
      key: draft.key,
      secret: draft.secret,
      enabled: draft.enabled,
      description: draft.description.trim() === '' ? null : draft.description.trim(),
    };
    const keeps = original !== null && original.value === null && draft.value === '';
    if (!keeps) next.value = draft.value;
    // The server matches stored values by key, so a renamed or unmasked secret must send its own.
    else if (draft.key !== original.key || !draft.secret) {
      const value = await valueOf(original);
      if (value === null) return;
      next.value = value;
    }
    const variables =
      original === null
        ? [...base.variables.map(keep), next]
        : base.variables.map((variable) => (variable.key === original.key ? next : keep(variable)));
    write.mutate({ base, input: withVariables(base, variables) });
  };

  const runImport = () => {
    const entries = parseEnvFile(importing ?? '');
    if (entries.length === 0) {
      toast('No KEY=value lines were found');
      return;
    }
    const { variables, counts } = mergeEntries(environment.variables, entries);
    write.mutate(
      { base: environment, input: withVariables(environment, variables) },
      {
        onSuccess: () =>
          toast(
            `Created: ${counts.created}, Updated: ${counts.updated}, Unchanged: ${counts.unchanged}`,
          ),
      },
    );
  };

  const needle = search.trim().toLocaleLowerCase();
  const rows = environment.variables.filter((variable) =>
    `${variable.key} ${variable.description ?? ''}`.toLocaleLowerCase().includes(needle),
  );

  return (
    <div className="stack">
      <div className="row-wrap">
        {renaming === null ? (
          <>
            <h2 className="text-lg font-bold text-[var(--strong)]" dir="auto">
              {environment.name}
            </h2>
            <button
              type="button"
              className="link-button"
              onClick={() => setRenaming({ name: environment.name, base: environment })}
            >
              Rename
            </button>
          </>
        ) : (
          <form
            className="row-wrap"
            onSubmit={(event) => {
              event.preventDefault();
              const { base, name } = renaming;
              write.mutate({
                base,
                input: { ...withVariables(base, base.variables.map(keep)), name: name.trim() },
              });
            }}
          >
            <input
              className="control control-small"
              aria-label="Environment name"
              dir="auto"
              required
              value={renaming.name}
              onChange={(event) => setRenaming({ ...renaming, name: event.target.value })}
            />
            <button
              type="submit"
              className="button button-small button-main"
              disabled={write.isPending}
            >
              Save name
            </button>
            <button type="button" className="button button-small" onClick={() => setRenaming(null)}>
              Cancel
            </button>
          </form>
        )}
        <button
          type="button"
          className="button button-small push-end"
          onClick={() => setImporting('')}
        >
          Import .env
        </button>
        <button
          type="button"
          className="button button-small button-main"
          onClick={() => setEditing({ variable: null, base: environment })}
        >
          <Plus className="size-3.5" />
          Add variable
        </button>
        <button
          type="button"
          className="button button-small button-danger"
          onClick={() => {
            remove.reset();
            // The version being decided about, even if a newer one arrives while deciding.
            setDeleting({ environment });
          }}
        >
          Delete
        </button>
      </div>

      {importing === null ? null : (
        <div className="inline-form">
          <label className="labelled">
            Import from .env
            <textarea
              className="control control-code"
              rows={5}
              dir="ltr"
              placeholder={'API_KEY=12345\nBASE_URL=https://api.example.com'}
              value={importing}
              onChange={(event) => setImporting(event.target.value)}
            />
          </label>
          <p className="hint-text">Lines starting with # are ignored. New keys are secrets.</p>
          <div className="row-wrap justify-end">
            <button
              type="button"
              className="button button-small"
              onClick={() => setImporting(null)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="button button-small button-main"
              disabled={write.isPending}
              onClick={runImport}
            >
              Import variables
            </button>
          </div>
        </div>
      )}
      {editing === null ? null : (
        <VariableForm
          key={editing.variable?.key ?? ''}
          variable={editing.variable}
          pending={write.isPending}
          onSave={(draft) => void saveVariable(draft)}
          onCancel={() => setEditing(null)}
        />
      )}
      {isStaleWrite(write.error) ? (
        <p className="error-text" role="alert">
          Someone else changed this environment. Their version is shown now; make your change again.
        </p>
      ) : (
        <ErrorText errors={[write.error, read.error]} />
      )}

      <input
        className="control control-small"
        aria-label="Search variables"
        placeholder="Search variables…"
        dir="auto"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />
      <div className="table-scroll">
        <table className="data-table data-table-stack">
          <thead>
            <tr>
              <th>Key</th>
              <th>Value</th>
              <th>Description</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map((variable) => (
              <tr key={variable.key} className={variable.enabled ? '' : 'opacity-60'}>
                <td>
                  <code dir="ltr">{variable.key}</code>
                  {variable.enabled ? null : <span className="tag ms-2">disabled</span>}
                </td>
                <td>
                  <code dir="ltr" className="break-all">
                    {variable.secret ? (shown.get(variable.key) ?? '••••••••') : variable.value}
                  </code>
                </td>
                <td dir="auto">{variable.description}</td>
                <td className="cell-actions">
                  {variable.secret ? (
                    <button
                      type="button"
                      className="link-button"
                      onClick={() => void toggle(variable)}
                    >
                      {shown.has(variable.key) ? 'Hide' : 'Show'}
                    </button>
                  ) : null}
                  <button type="button" className="link-button" onClick={() => void copy(variable)}>
                    Copy
                  </button>
                  <button
                    type="button"
                    className="link-button"
                    onClick={() => setEditing({ variable, base: environment })}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="link-button !text-[var(--danger)]"
                    onClick={() => setDeleting(variable)}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length === 0 ? (
        <p className="empty">
          {environment.variables.length === 0
            ? 'No variables in this environment.'
            : 'No variables match your search.'}
        </p>
      ) : null}

      {deleting === null ? null : (
        <ConfirmModal
          title={'environment' in deleting ? 'Delete environment?' : 'Delete variable?'}
          confirmLabel="Delete"
          pending={remove.isPending || write.isPending}
          error={remove.error?.message ?? null}
          onConfirm={() =>
            'environment' in deleting
              ? remove.mutate(deleting.environment)
              : write.mutate({
                  base: environment,
                  input: withVariables(
                    environment,
                    environment.variables.filter((v) => v.key !== deleting.key).map(keep),
                  ),
                })
          }
          onCancel={() => setDeleting(null)}
        >
          {'environment' in deleting ? (
            <>
              <bdi>{environment.name}</bdi> and all its variables will be removed.
            </>
          ) : (
            <>
              <code dir="ltr">{deleting.key}</code> will be removed.
            </>
          )}
        </ConfirmModal>
      )}
    </div>
  );
}
