import { Plus, X } from 'lucide-react';
import { useRef, useState } from 'react';

import type { JsonObject } from '@/shared/types/json';

import { syncPathParameters } from '@/entities/api-document/draft/pathParameters';
import { exampleProblem, pathNames, pathProblem } from '@/entities/api-document/draft/problems';
import {
  draftId,
  type ParameterDraft,
  type RequestDraft,
} from '@/entities/api-document/draft/types';
import { statusLabels } from '@/entities/api-document/model/labels';
import {
  httpMethods,
  parameterLocations,
  requestStatuses,
} from '@/entities/api-document/model/types';
import { OptionalBody } from '@/features/request-editor/ui/BodyEditor';
import { MarkdownField } from '@/features/request-editor/ui/MarkdownField';
import { CodeField } from '@/shared/ui/code-field/CodeField';

const parameterTypes = [
  'string',
  'integer',
  'number',
  'boolean',
  'string (uuid)',
  'string (date)',
  'string (date-time)',
  'string[]',
  'integer[]',
  'object',
];

interface RequestFormProps {
  draft: RequestDraft;
  before: RequestDraft | null;
  document: JsonObject;
  knownTags: readonly string[];
  onChange: (draft: RequestDraft) => void;
}

export function RequestForm({ draft, before, document, knownTags, onChange }: RequestFormProps) {
  const set = (changes: Partial<RequestDraft>) => onChange({ ...draft, ...changes });
  const remembered = useRef(new Map<string, ParameterDraft>());
  const [tag, setTag] = useState('');
  const invalidPath = draft.path === '/' ? null : pathProblem(draft.path);
  const names = pathNames(draft.path);

  const setPath = (path: string) =>
    onChange(syncPathParameters({ ...draft, path }, remembered.current));

  const addTag = () => {
    const name = tag.trim();
    if (name !== '' && !draft.tags.includes(name)) set({ tags: [...draft.tags, name] });
    setTag('');
  };

  const addParameter = (location: 'query' | 'header') =>
    set({
      parameters: [
        ...draft.parameters,
        {
          id: draftId(),
          name: '',
          location,
          required: false,
          type: 'string',
          values: [],
          description: '',
          example: '',
        },
      ],
    });

  return (
    <div className="edit-columns">
      <div>
        <section className="card-porcelain edit-card">
          <header>Endpoint</header>
          <div className="row-wrap" role="group" aria-label="Method">
            {httpMethods.map((method) => (
              <button
                key={method}
                type="button"
                className={`method-choice method-${method}`}
                aria-pressed={draft.method === method}
                onClick={() => set({ method })}
              >
                {method}
              </button>
            ))}
          </div>
          <div className="labelled">
            Path
            <CodeField
              label="Path"
              rows={1}
              singleLine
              placeholder="/planets/{planetId}"
              invalid={invalidPath !== null}
              value={draft.path}
              onChange={setPath}
            />
          </div>
          {invalidPath !== null ? (
            <p className="error-text">{invalidPath}</p>
          ) : (
            <p className="hint-text">
              {names.length > 0
                ? `Path parameters: ${names.map((name) => `{${name}}`).join(' ')} — set their type below.`
                : 'Write {name} in the path to add a path parameter.'}
            </p>
          )}
          <label className="labelled">
            Name
            <input
              className="control"
              dir="auto"
              placeholder="What does it do?"
              value={draft.summary}
              onChange={(event) => set({ summary: event.target.value })}
            />
          </label>
          <MarkdownField
            label="Description"
            placeholder="Detailed explanation…"
            value={draft.description}
            onChange={(description) => set({ description })}
          />
          <div className="labelled">
            Tags — requests are grouped by these
            <div className="row-wrap">
              {draft.tags.map((name) => (
                <span key={name} className="tag-chip">
                  <bdi>{name}</bdi>
                  <button
                    type="button"
                    aria-label={`Remove tag ${name}`}
                    onClick={() => set({ tags: draft.tags.filter((other) => other !== name) })}
                  >
                    <X className="size-3" />
                  </button>
                </span>
              ))}
              <input
                className="control control-small w-52"
                aria-label="Add a tag"
                placeholder="add a tag, press Enter"
                list="known-tags"
                dir="auto"
                value={tag}
                onChange={(event) => setTag(event.target.value)}
                onBlur={addTag}
                onKeyDown={(event) => {
                  if (event.key !== 'Enter') return;
                  event.preventDefault();
                  addTag();
                }}
              />
              <datalist id="known-tags">
                {knownTags.map((name) => (
                  <option key={name} value={name} />
                ))}
              </datalist>
            </div>
          </div>
          <div className="row-wrap">
            <label className="check">
              <input
                type="checkbox"
                checked={draft.secured}
                onChange={(event) => set({ secured: event.target.checked })}
              />
              Needs authentication
            </label>
            <label className="check push-end">
              Status
              <select
                className="control control-small w-auto"
                value={draft.status}
                onChange={(event) =>
                  set({
                    status:
                      requestStatuses.find((status) => status === event.target.value) ?? 'draft',
                  })
                }
              >
                {requestStatuses.map((status) => (
                  <option key={status} value={status}>
                    {statusLabels[status]}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </section>

        <section className="card-porcelain edit-card">
          <header>Parameters</header>
          {draft.parameters.length === 0 ? <p className="hint-text">None yet.</p> : null}
          {draft.parameters.map((parameter) => (
            <ParameterRow
              key={parameter.id}
              parameter={parameter}
              onChange={(next) =>
                set({
                  parameters:
                    next === null
                      ? draft.parameters.filter((other) => other.id !== parameter.id)
                      : draft.parameters.map((other) => (other.id === parameter.id ? next : other)),
                })
              }
            />
          ))}
          <div className="row-wrap">
            <button
              type="button"
              className="button button-small"
              onClick={() => addParameter('query')}
            >
              <Plus className="size-3.5" />
              Query
            </button>
            <button
              type="button"
              className="button button-small"
              onClick={() => addParameter('header')}
            >
              <Plus className="size-3.5" />
              Header
            </button>
            {names.length === 0 ? (
              <button
                type="button"
                className="link-button push-end"
                onClick={() => setPath(`${draft.path.replace(/\/$/, '')}/{id}`)}
              >
                No path variables in the path. Add one now
              </button>
            ) : null}
          </div>
        </section>
      </div>

      <div>
        <section className="card-porcelain edit-card">
          <header>
            Request body
            {draft.body === null ? null : (
              <label className="check push-end font-normal">
                <input
                  type="checkbox"
                  checked={draft.body.required}
                  onChange={(event) =>
                    draft.body && set({ body: { ...draft.body, required: event.target.checked } })
                  }
                />
                required
              </label>
            )}
          </header>
          {draft.body === null ? null : (
            <input
              className="control control-small"
              aria-label="Body description"
              placeholder="What is this body? (optional)"
              dir="auto"
              value={draft.body.description}
              onChange={(event) =>
                draft.body && set({ body: { ...draft.body, description: event.target.value } })
              }
            />
          )}
          <OptionalBody
            body={draft.body}
            before={before?.body ?? null}
            document={document}
            empty="This request has no body."
            onChange={(body) => set({ body })}
          />
        </section>
      </div>
    </div>
  );
}

function ParameterRow(props: {
  parameter: ParameterDraft;
  onChange: (parameter: ParameterDraft | null) => void;
}) {
  const { parameter, onChange } = props;
  const set = (changes: Partial<ParameterDraft>) => onChange({ ...parameter, ...changes });
  const fixed = parameter.location === 'path';
  const problem = exampleProblem(parameter);
  const label = parameter.name || 'new parameter';
  const [values, setValues] = useState(parameter.values.join(', '));

  return (
    <div className="parameter-row">
      {fixed ? (
        <span className="tag justify-self-start">path</span>
      ) : (
        <select
          className="control control-small"
          aria-label={`Location of ${label}`}
          value={parameter.location}
          onChange={(event) =>
            set({
              location:
                parameterLocations.find((location) => location === event.target.value) ?? 'query',
            })
          }
        >
          {parameterLocations
            .filter((location) => location !== 'path')
            .map((location) => (
              <option key={location}>{location}</option>
            ))}
        </select>
      )}
      {fixed ? (
        <code className="font-bold text-[var(--strong)]">
          <bdi>{`{${parameter.name}}`}</bdi>
        </code>
      ) : (
        <input
          className="control control-small control-code"
          aria-label="Parameter name"
          placeholder="name"
          dir="auto"
          value={parameter.name}
          onChange={(event) => set({ name: event.target.value })}
        />
      )}
      <select
        className="control control-small"
        aria-label={`Type of ${label}`}
        aria-invalid={parameter.type === ''}
        value={parameter.type}
        onChange={(event) => set({ type: event.target.value })}
      >
        <option value="">Choose type…</option>
        {[...new Set([...parameterTypes, parameter.type])]
          .filter((type) => type !== '')
          .map((type) => (
            <option key={type}>{type}</option>
          ))}
      </select>
      <label className="check">
        <input
          type="checkbox"
          checked={parameter.required}
          disabled={fixed}
          onChange={(event) => set({ required: event.target.checked })}
        />
        required
      </label>
      {fixed ? (
        <span />
      ) : (
        <button
          type="button"
          className="icon-button"
          aria-label={`Remove ${label}`}
          onClick={() => onChange(null)}
        >
          <X />
        </button>
      )}
      <div className="wide">
        <input
          className="control control-small"
          aria-label={`Example of ${label}`}
          aria-invalid={problem !== null}
          placeholder="example"
          dir="auto"
          value={parameter.example}
          onChange={(event) => set({ example: event.target.value })}
        />
        <input
          className="control control-small"
          aria-label={`Description of ${label}`}
          placeholder="description"
          dir="auto"
          value={parameter.description}
          onChange={(event) => set({ description: event.target.value })}
        />
        <input
          className="control control-small"
          aria-label={`Allowed values of ${label}`}
          placeholder="allowed values, comma separated (optional)"
          dir="auto"
          value={values}
          onChange={(event) => setValues(event.target.value)}
          onBlur={() =>
            set({
              values: values
                .split(/[,،]/)
                .map((value) => value.trim())
                .filter((value) => value !== ''),
            })
          }
        />
        {problem === null ? null : <p className="error-text">The example {problem}.</p>}
      </div>
    </div>
  );
}
