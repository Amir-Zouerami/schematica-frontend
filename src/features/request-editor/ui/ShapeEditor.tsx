import { MoreHorizontal, Plus, X } from 'lucide-react';
import { useState, type CSSProperties } from 'react';

import { newField } from '@/entities/api-document/draft/shape';
import { fieldKinds, type FieldKind, type ShapeField } from '@/entities/api-document/draft/types';

const formats: Partial<Record<FieldKind, readonly string[]>> = {
  string: ['date', 'date-time', 'email', 'uuid', 'uri', 'password', 'binary'],
  integer: ['int32', 'int64'],
  number: ['float', 'double'],
};

interface ShapeEditorProps {
  fields: readonly ShapeField[];
  onChange: (fields: ShapeField[]) => void;
}

/** The fields of a body, editable by hand. */
export function ShapeEditor({ fields, onChange }: ShapeEditorProps) {
  return (
    <div className="shape">
      {fields.length === 0 ? (
        <p className="empty">No fields yet. Paste an example, or add fields yourself.</p>
      ) : (
        <>
          <div className="shape-row shape-head" aria-hidden="true">
            <span>Name</span>
            <span>Type</span>
            <span />
            <span />
            <span className="shape-description">Description</span>
            <span />
          </div>
          <Rows fields={fields} depth={0} onChange={onChange} />
        </>
      )}
      <button
        type="button"
        className="button button-small mt-2"
        onClick={() => onChange([...fields, newField()])}
      >
        <Plus className="size-3.5" />
        Field
      </button>
    </div>
  );
}

function Rows({ fields, depth, onChange }: ShapeEditorProps & { depth: number }) {
  return fields.map((field) => (
    <Row
      key={field.id}
      field={field}
      depth={depth}
      onChange={(next) =>
        onChange(
          next === null
            ? fields.filter((candidate) => candidate.id !== field.id)
            : fields.map((candidate) => (candidate.id === field.id ? next : candidate)),
        )
      }
    />
  ));
}

interface RowProps {
  field: ShapeField;
  depth: number;
  /** Null removes the field. */
  onChange: (field: ShapeField | null) => void;
}

function Row({ field, depth, onChange }: RowProps) {
  const [more, setMore] = useState(false);
  // Anything changed by hand is decided from then on.
  const set = (changes: Partial<ShapeField>) => onChange({ ...field, ...changes, fixed: true });
  const indent = { '--depth': depth } as CSSProperties;
  const label = field.name === '' ? 'new field' : field.name;

  return (
    <>
      <div className="shape-row" style={indent}>
        <span className="shape-name">
          <input
            className="control control-small control-code"
            aria-label={`Name of ${label}`}
            placeholder="field name"
            dir="auto"
            value={field.name}
            onChange={(event) => set({ name: event.target.value })}
          />
        </span>
        <select
          className="control control-small"
          aria-label={`Type of ${label}`}
          value={field.kind}
          onChange={(event) =>
            set({
              kind: fieldKinds.find((kind) => kind === event.target.value) ?? 'any',
              format: '',
            })
          }
        >
          {fieldKinds.map((kind) => (
            <option key={kind}>{kind}</option>
          ))}
        </select>
        <button
          type="button"
          className="chip"
          aria-pressed={field.list}
          onClick={() => set({ list: !field.list })}
        >
          list
        </button>
        <button
          type="button"
          className="chip"
          aria-pressed={field.required}
          onClick={() => set({ required: !field.required })}
        >
          required
        </button>
        <span className="shape-description">
          <input
            className="control control-small"
            aria-label={`Description of ${label}`}
            placeholder="description"
            dir="auto"
            value={field.description}
            onChange={(event) => set({ description: event.target.value })}
          />
        </span>
        <span className="shape-actions">
          {field.kind === 'object' ? (
            <button
              type="button"
              className="icon-button"
              aria-label={`Add a field inside ${label}`}
              onClick={() => set({ children: [...field.children, newField()] })}
            >
              <Plus />
            </button>
          ) : null}
          <button
            type="button"
            className="icon-button"
            aria-label={`More about ${label}`}
            aria-expanded={more}
            onClick={() => setMore(!more)}
          >
            <MoreHorizontal />
          </button>
          <button
            type="button"
            className="icon-button"
            aria-label={`Remove ${label}`}
            onClick={() => onChange(null)}
          >
            <X />
          </button>
        </span>
      </div>
      {more ? (
        <div className="shape-more" style={indent}>
          <label className="labelled">
            Format
            <select
              className="control control-small"
              value={field.format}
              onChange={(event) => set({ format: event.target.value })}
            >
              <option value="">—</option>
              {[...new Set([...(formats[field.kind] ?? []), field.format])]
                .filter((format) => format !== '')
                .map((format) => (
                  <option key={format}>{format}</option>
                ))}
            </select>
          </label>
          <ValuesInput values={field.values} onChange={(values) => set({ values })} />
          <label className="labelled">
            Example value
            <input
              className="control control-small"
              dir="auto"
              value={field.example}
              onChange={(event) => set({ example: event.target.value })}
            />
          </label>
        </div>
      ) : null}
      {field.kind === 'object' ? (
        <Rows
          fields={field.children}
          depth={depth + 1}
          onChange={(children) => set({ children })}
        />
      ) : null}
    </>
  );
}

/** Comma-separated values, split when editing ends so that typing a comma is not interrupted. */
export function ValuesInput(props: { values: string[]; onChange: (values: string[]) => void }) {
  const [text, setText] = useState(props.values.join(', '));
  return (
    <label className="labelled">
      Allowed values
      <input
        className="control control-small"
        placeholder="comma separated"
        dir="auto"
        value={text}
        onChange={(event) => setText(event.target.value)}
        onBlur={() =>
          props.onChange(
            text
              .split(/[,،]/)
              .map((value) => value.trim())
              .filter((value) => value !== ''),
          )
        }
      />
    </label>
  );
}
