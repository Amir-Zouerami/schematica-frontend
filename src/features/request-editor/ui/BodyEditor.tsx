import { Plus } from 'lucide-react';
import { type KeyboardEvent, useState } from 'react';

import { textProblem } from '@/entities/api-document/draft/problems';
import { emptyBody, exampleText, isJsonType } from '@/entities/api-document/draft/readDraft';
import { componentOf, readShape, shapeSchema } from '@/entities/api-document/draft/shape';
import { type BodyDraft, draftId } from '@/entities/api-document/draft/types';
import { bodySchema } from '@/entities/api-document/draft/writeOperation';
import { componentSchemas } from '@/entities/api-document/model/components';
import { asObject } from '@/entities/api-document/model/json';
import { exampleOf } from '@/entities/api-document/model/schema';
import { inferBody } from '@/features/request-editor/model/saveRequest';
import { ShapeEditor } from '@/features/request-editor/ui/ShapeEditor';
import { SchemaCodeArea } from '@/features/schemas/SchemaCodeArea';
import { isJsonValue, type JsonObject } from '@/shared/types/json';
import { Segmented } from '@/shared/ui/porcelain/Segmented';

const contentTypes = [
  'application/json',
  'application/x-www-form-urlencoded',
  'multipart/form-data',
  'application/xml',
  'text/plain',
  'application/octet-stream',
];

type View = 'example' | 'shape' | 'schema';

interface BodyEditorProps {
  body: BodyDraft;
  /** The body when editing began; examples are only re-read once they differ from it. */
  before: BodyDraft | null;
  document: JsonObject;
  onChange: (body: BodyDraft) => void;
}

const schemaOf = (body: BodyDraft) => JSON.stringify(bodySchema(body), null, 2);

function formatted(text: string): string | null {
  try {
    return JSON.stringify(JSON.parse(text), null, 2);
  } catch {
    return null;
  }
}

/** Opens on the example. The shape and JSON Schema are worked out from it and stay editable. */
export function BodyEditor({ body, before, document, onChange }: BodyEditorProps) {
  const [view, setView] = useState<View>('example');
  const [index, setIndex] = useState(0);
  const [schemaText, setSchemaText] = useState('');
  const [schemaError, setSchemaError] = useState('');
  const examples =
    body.examples.length > 0 ? body.examples : [{ id: 'new', name: 'Example', text: '' }];
  const example = examples[Math.min(index, examples.length - 1)];
  if (example === undefined) return null;
  const json = isJsonType(body.contentType);
  const problem = textProblem(example.text, body.contentType);

  const setExample = (changes: { name?: string; text?: string }) =>
    onChange({
      ...body,
      examples: examples.map((entry) =>
        entry.id === example.id
          ? { ...entry, ...changes, id: entry.id === 'new' ? draftId() : entry.id }
          : entry,
      ),
    });

  const infer = () => {
    const next = inferBody(body, before);
    if (next !== body) onChange(next);
    return next;
  };

  const open = (next: View) => {
    const current = view === 'example' ? infer() : body;
    if (next === 'schema') {
      setSchemaText(schemaOf(current));
      setSchemaError('');
    }
    setView(next);
  };

  const prettify = () => {
    const text = formatted(example.text);
    if (text !== null) setExample({ text });
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.ctrlKey && event.shiftKey && event.key.toLowerCase() === 'i') {
      event.preventDefault();
      prettify();
    }
  };

  const applySchema = () => {
    try {
      const parsed: unknown = JSON.parse(schemaText);
      if (!isJsonValue(parsed)) throw new Error('not a schema');
      const schema = asObject(parsed);
      const list = schema['items'] !== undefined;
      const item = list ? schema['items'] : schema;
      onChange({ ...body, list, component: componentOf(item), shape: readShape(document, item) });
      setSchemaError('');
      setView('shape');
    } catch (error) {
      setSchemaError(`Not a valid schema: ${error instanceof Error ? error.message : ''}`);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="row-wrap">
        <select
          className="control control-small w-auto"
          aria-label="Content type"
          value={body.contentType}
          onChange={(event) => onChange({ ...body, contentType: event.target.value })}
        >
          {[...new Set([body.contentType, ...contentTypes])].map((type) => (
            <option key={type}>{type}</option>
          ))}
        </select>
        <Segmented
          label="Body view"
          value={view}
          options={[
            {
              value: 'example',
              label: examples.length > 1 ? `Examples · ${examples.length}` : 'Example',
            },
            { value: 'shape', label: `Shape · ${body.shape.length}` },
            { value: 'schema', label: 'JSON Schema' },
          ]}
          onChange={open}
        />
      </div>

      {view !== 'example' && body.component !== null ? (
        <p className="hint-text">
          This body uses the <b>{body.component}</b> component. Changing the shape here gives this
          request its own copy; edit the component under Schemas to change it everywhere.
        </p>
      ) : null}

      {view === 'example' ? (
        <>
          <div className="row-wrap">
            {examples.map((entry, at) => (
              <button
                key={entry.id}
                type="button"
                className="chip"
                aria-pressed={entry.id === example.id}
                onClick={() => setIndex(at)}
              >
                <bdi>{entry.name || `Example ${at + 1}`}</bdi>
              </button>
            ))}
            <button
              type="button"
              className="chip"
              aria-label="Add another example"
              onClick={() => {
                onChange({
                  ...body,
                  examples: [
                    ...examples.map((entry) =>
                      entry.id === 'new' ? { ...entry, id: draftId() } : entry,
                    ),
                    { id: draftId(), name: `Example ${examples.length + 1}`, text: '' },
                  ],
                });
                setIndex(examples.length);
              }}
            >
              <Plus className="size-3.5" />
            </button>
          </div>
          <div className="row-wrap">
            {examples.length > 1 ? (
              <>
                <input
                  className="control control-small w-48"
                  aria-label="Example name"
                  dir="auto"
                  value={example.name}
                  onChange={(event) => setExample({ name: event.target.value })}
                />
                <button
                  type="button"
                  className="button button-small button-danger"
                  onClick={() => {
                    onChange({ ...body, examples: examples.filter((e) => e.id !== example.id) });
                    setIndex(0);
                  }}
                >
                  Remove
                </button>
              </>
            ) : null}
            {json ? (
              <button
                type="button"
                className="button button-small push-end"
                title="Ctrl+Shift+I"
                onClick={prettify}
              >
                Prettify
              </button>
            ) : null}
          </div>
          <textarea
            className="control control-code"
            aria-label="Example body"
            rows={14}
            dir="ltr"
            spellCheck={false}
            placeholder="Paste a real body here. The shape and JSON Schema are worked out from it."
            aria-invalid={problem !== null}
            value={example.text}
            onChange={(event) => setExample({ text: event.target.value })}
            onBlur={infer}
            onKeyDown={onKeyDown}
          />
          <div className="row-wrap">
            <span className="error-text">{problem}</span>
            {body.shape.length > 0 ? (
              <button
                type="button"
                className="link-button push-end"
                onClick={() =>
                  setExample({
                    text: exampleText(
                      exampleOf(
                        body.list
                          ? { type: 'array', items: shapeSchema(body.shape) }
                          : shapeSchema(body.shape),
                      ),
                    ),
                  })
                }
              >
                Write an example from the shape
              </button>
            ) : null}
          </div>
        </>
      ) : view === 'shape' ? (
        <>
          <p className="hint-text">
            Worked out from the example. Correct anything guessed wrong; your changes are kept.
          </p>
          <ShapeEditor
            fields={body.shape}
            onChange={(shape) => onChange({ ...body, shape, component: null })}
          />
          <button
            type="button"
            className="link-button self-end"
            onClick={() => onChange(inferBody({ ...body, shape: [] }, null))}
          >
            Reset to the example
          </button>
        </>
      ) : (
        <>
          <SchemaCodeArea
            label="JSON Schema"
            rows={16}
            value={schemaText}
            components={componentSchemas(document)}
            onChange={setSchemaText}
          />
          <div className="row-wrap">
            <span className="error-text">{schemaError}</span>
            <button
              type="button"
              className="button button-small button-main push-end"
              onClick={applySchema}
            >
              Apply to shape
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export function OptionalBody(props: {
  body: BodyDraft | null;
  before: BodyDraft | null;
  document: JsonObject;
  empty: string;
  onChange: (body: BodyDraft | null) => void;
}) {
  if (props.body === null) {
    return (
      <>
        <p className="hint-text">{props.empty}</p>
        <button
          type="button"
          className="button button-small self-start"
          onClick={() => props.onChange(emptyBody())}
        >
          <Plus className="size-3.5" />
          Add a body
        </button>
      </>
    );
  }
  return (
    <>
      <BodyEditor
        body={props.body}
        before={props.before}
        document={props.document}
        onChange={props.onChange}
      />
      <button type="button" className="link-button self-end" onClick={() => props.onChange(null)}>
        Remove body
      </button>
    </>
  );
}
