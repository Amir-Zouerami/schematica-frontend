import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useState } from 'react';

import { documentQuery } from '@/entities/api-document/documentQuery';
import {
  componentSchemas,
  renameSchema,
  schemaRef,
} from '@/entities/api-document/model/components';
import { startDocument } from '@/entities/document/startDocument';
import { useGateways } from '@/entities/gateways/gateways';
import { SchemaCodeArea } from '@/features/schemas/SchemaCodeArea';
import {
  newSchemaForm,
  readSchemaForm,
  type SchemaForm,
  schemaFormOf,
} from '@/features/schemas/schemaForm';
import { isStaleWrite } from '@/shared/api/errors';
import { CodeBlock } from '@/shared/ui/porcelain/CodeBlock';
import { ErrorText } from '@/shared/ui/porcelain/ErrorText';
import { ConfirmModal } from '@/shared/ui/porcelain/Modal';
import { Segmented } from '@/shared/ui/porcelain/Segmented';
import { copyText, toast } from '@/shared/ui/porcelain/toast';

interface SchemasSectionProps {
  projectId: string;
  projectName: string;
  canEdit: boolean;
}

/** The component schemas shared by the project's requests. */
export function SchemasSection({ projectId, projectName, canEdit }: SchemasSectionProps) {
  const { documents, transfer } = useGateways();
  const client = useQueryClient();
  const query = documentQuery(documents, projectId);
  const document = useQuery(query);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState<SchemaForm | null>(null);
  /** The form as it was opened, to tell whether anything was typed. */
  const [opened, setOpened] = useState<SchemaForm | null>(null);
  /** Asked for while there were unsaved changes, and waiting for the answer. */
  const [leavingFor, setLeavingFor] = useState<SchemaForm | null>(null);
  /** The revision the form was read from, so saving never undoes a change made since. */
  const [etag, setEtag] = useState<string | null>(null);
  const [tab, setTab] = useState<'metadata' | 'schema'>('schema');
  const [deleting, setDeleting] = useState(false);

  const components = componentSchemas(document.data?.document ?? {});
  const needle = search.trim().toLocaleLowerCase();
  const listed = components.filter((component) =>
    `${component.name} ${component.description}`.toLocaleLowerCase().includes(needle),
  );

  const open = (next: SchemaForm) => {
    setForm(next);
    setOpened(next);
    setLeavingFor(null);
    setEtag(document.data?.etag ?? null);
    save.reset();
    remove.reset();
  };
  const refresh = () => client.invalidateQueries({ queryKey: query.queryKey });
  const dirty = JSON.stringify(form) !== JSON.stringify(opened);
  const choose = (next: SchemaForm) => {
    if (next.original !== null && next.original === form?.original) return;
    if (dirty) setLeavingFor(next);
    else open(next);
    if (next.original === null) setTab('metadata');
  };

  const save = useMutation({
    mutationFn: async (draft: SchemaForm) => {
      const { name, schema } = readSchemaForm(draft);
      if (name !== draft.original && components.some((component) => component.name === name)) {
        throw new Error('A schema with this name already exists.');
      }
      let current = document.data;
      if (current === null || current === undefined) {
        await startDocument(transfer, projectId, projectName);
        current = await client.fetchQuery({ ...query, staleTime: 0 });
        if (current === null) throw new Error('The document could not be created.');
      }
      const precondition = etag ?? current.etag;
      if (draft.original === null || draft.original === name) {
        await documents.saveSchema(projectId, precondition, name, schema);
      } else {
        const renamed = renameSchema(current.document, draft.original, name, schema);
        await documents.replace(projectId, precondition, JSON.stringify(renamed));
      }
      return { name, schema };
    },
    onSuccess: async ({ name }, draft) => {
      await refresh();
      // Form and version come from one read, so a save made in between is shown, not overwritten.
      const latest = await client.ensureQueryData(query);
      const saved = componentSchemas(latest?.document ?? {}).find((entry) => entry.name === name);
      const next = saved === undefined ? null : schemaFormOf(saved);
      setForm(next);
      setOpened(next);
      setEtag(latest?.etag ?? null);
      toast(draft.original === null ? 'Schema created' : 'Schema saved');
    },
    onError: refresh,
  });
  const remove = useMutation({
    mutationFn: (name: string) => documents.deleteSchema(projectId, etag ?? '', name),
    onSuccess: async () => {
      setDeleting(false);
      setForm(null);
      setOpened(null);
      await refresh();
      toast('Schema deleted');
    },
    onError: refresh,
  });

  const reload = () => {
    const latest = components.find((component) => component.name === form?.original);
    if (latest === undefined) {
      setForm(null);
      setOpened(null);
    } else open(schemaFormOf(latest));
  };
  const stale = isStaleWrite(save.error) || isStaleWrite(remove.error);

  return (
    <div className="split-page">
      <aside className="card-porcelain">
        <div className="row-wrap mb-3">
          <input
            className="control control-small flex-1"
            aria-label="Search schemas"
            placeholder="Search schemas…"
            dir="auto"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          {canEdit ? (
            <button
              type="button"
              className="button button-small button-main"
              onClick={() => choose(newSchemaForm())}
            >
              <Plus className="size-3.5" />
              Create
            </button>
          ) : null}
        </div>
        {document.isPending ? <p className="empty">Loading…</p> : null}
        {document.isSuccess && listed.length === 0 ? (
          <p className="empty">No schemas found.</p>
        ) : null}
        {listed.map((component) => (
          <button
            key={component.name}
            type="button"
            className="pick-row"
            aria-current={form?.original === component.name}
            onClick={() => choose(schemaFormOf(component))}
          >
            <b dir="auto">{component.name}</b>
            <small dir="auto">{component.description}</small>
          </button>
        ))}
        <ErrorText errors={[document.error]} />
      </aside>

      <section className="card-porcelain">
        {form === null ? (
          <p className="empty">Choose a schema to read it.</p>
        ) : (
          <div className="stack">
            <div className="row-wrap">
              <Segmented
                label="Schema view"
                value={tab}
                options={[
                  { value: 'metadata', label: 'Metadata' },
                  { value: 'schema', label: 'JSON Schema' },
                ]}
                onChange={setTab}
              />
              {form.original === null ? null : (
                <button
                  type="button"
                  className="button button-small push-end"
                  onClick={() => void copyText(`$ref: '${schemaRef(form.original ?? '')}'`)}
                >
                  Copy $ref
                </button>
              )}
            </div>
            {/* Locked while saving: what is saved is read back into these fields. */}
            <fieldset className="contents" disabled={save.isPending}>
              {tab === 'metadata' ? (
                <>
                  <label className="labelled">
                    Name
                    <input
                      className="control"
                      dir="auto"
                      placeholder="e.g. User"
                      disabled={!canEdit}
                      value={form.name}
                      onChange={(event) => setForm({ ...form, name: event.target.value })}
                    />
                  </label>
                  <label className="labelled">
                    Description
                    <textarea
                      className="control"
                      rows={3}
                      dir="auto"
                      placeholder="What does this object represent?"
                      disabled={!canEdit}
                      value={form.description}
                      onChange={(event) => setForm({ ...form, description: event.target.value })}
                    />
                  </label>
                  {form.original !== null && form.name.trim() !== form.original ? (
                    <p className="hint-text">References to {form.original} are updated with it.</p>
                  ) : null}
                </>
              ) : canEdit ? (
                <SchemaCodeArea
                  label="JSON Schema"
                  rows={18}
                  readOnly={save.isPending}
                  value={form.text}
                  components={components.filter((component) => component.name !== form.original)}
                  onChange={(text) => setForm({ ...form, text })}
                />
              ) : (
                <CodeBlock code={form.text} language="json" />
              )}
            </fieldset>
            {stale ? (
              <p className="error-text" role="alert">
                The document changed since you opened this schema.{' '}
                <button type="button" className="link-button" onClick={reload}>
                  Load the latest version
                </button>
              </p>
            ) : (
              <ErrorText errors={[save.error]} />
            )}
            {canEdit ? (
              <div className="row-wrap">
                {form.original === null ? null : (
                  <button
                    type="button"
                    className="button button-danger"
                    onClick={() => setDeleting(true)}
                  >
                    Delete schema
                  </button>
                )}
                <button
                  type="button"
                  className="button button-main push-end"
                  disabled={save.isPending}
                  onClick={() => save.mutate(form)}
                >
                  {form.original === null ? 'Create schema' : 'Save changes'}
                </button>
              </div>
            ) : null}
          </div>
        )}
      </section>

      {leavingFor === null ? null : (
        <ConfirmModal
          title="Discard unsaved changes?"
          confirmLabel="Discard changes"
          onConfirm={() => open(leavingFor)}
          onCancel={() => setLeavingFor(null)}
        >
          The schema you are editing has changes that were not saved.
        </ConfirmModal>
      )}
      {deleting && form !== null && form.original !== null ? (
        <ConfirmModal
          title="Delete schema?"
          confirmLabel="Delete schema"
          pending={remove.isPending}
          error={remove.error?.message ?? null}
          onConfirm={() => remove.mutate(form.original ?? '')}
          onCancel={() => setDeleting(false)}
        >
          <bdi>{form.original}</bdi> will be removed from the document.
        </ConfirmModal>
      ) : null}
    </div>
  );
}
