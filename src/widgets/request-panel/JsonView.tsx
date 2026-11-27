import { useState } from 'react';

import type { Field } from '@/entities/api-document/model/types';
import type { JsonValue } from '@/shared/types/json';

import { Markdown } from '@/shared/ui/markdown';

/** Objects below this level start folded. */
const openDepth = 2;

/** The example, annotated: a line with a documented field opens its description. */
export function JsonView({ value, fields }: { value: JsonValue; fields: readonly Field[] }) {
  return (
    <div className="json" dir="ltr">
      <JsonNode value={value} name={null} fields={fields} depth={0} last />
    </div>
  );
}

interface JsonNodeProps {
  value: JsonValue;
  name: string | null;
  /** Fields of the object that holds this entry, or of the entry itself for list items and the root. */
  fields: readonly Field[];
  depth: number;
  last: boolean;
}

function Scalar({ value }: { value: JsonValue }) {
  return typeof value === 'string' ? (
    <span className="json-string" dir="auto">
      {JSON.stringify(value)}
    </span>
  ) : (
    <span className="json-literal">{JSON.stringify(value)}</span>
  );
}

function JsonNode({ value, name, fields, depth, last }: JsonNodeProps) {
  const [open, setOpen] = useState(depth < openDepth);
  const [explained, setExplained] = useState(false);
  const field = name === null ? undefined : fields.find((candidate) => candidate.name === name);
  const indent = { paddingInlineStart: 14 + depth * 20 };
  const comma = last ? '' : ',';
  const key =
    name === null ? null : (
      <>
        <span className="json-key" dir="auto">
          {JSON.stringify(name)}
        </span>
        :{' '}
      </>
    );

  const line = (content: React.ReactNode) => (
    <>
      <div
        className="json-line"
        style={indent}
        data-field={field !== undefined}
        data-open={explained}
        onClick={field === undefined ? undefined : () => setExplained(!explained)}
      >
        <span>{content}</span>
        {field === undefined ? null : (
          <span className="json-hint">
            {field.required ? (
              <span className="required-mark" title="Required">
                *
              </span>
            ) : null}
            {field.values.length > 0 ? `one of ${field.values.length}` : null}
          </span>
        )}
      </div>
      {explained && field !== undefined ? <FieldDetail field={field} /> : null}
    </>
  );

  if (value === null || typeof value !== 'object') {
    return line(
      <>
        {key}
        <Scalar value={value} />
        {comma}
      </>,
    );
  }

  const isList = Array.isArray(value);
  const entries: [string | null, JsonValue][] = Array.isArray(value)
    ? value.map((item) => [null, item])
    : Object.entries(value);
  const [opening, closing] = isList ? ['[', ']'] : ['{', '}'];
  if (entries.length === 0) {
    return line(
      <>
        {key}
        {opening}
        {closing}
        {comma}
      </>,
    );
  }

  const toggle = (label: React.ReactNode, className: string) => (
    <button
      type="button"
      className={className}
      aria-expanded={open}
      onClick={(event) => {
        event.stopPropagation();
        setOpen(!open);
      }}
    >
      {label}
    </button>
  );
  const count = `${entries.length} ${isList ? 'item' : 'field'}${entries.length === 1 ? '' : 's'}`;

  if (!open) {
    return line(
      <>
        {toggle('▸', 'json-fold')}
        {key}
        {opening} {toggle(count, 'json-more')} {closing}
        {comma}
      </>,
    );
  }

  // A named object or list describes its members with its own children; items inherit their list's.
  const inner = field === undefined ? fields : field.children;
  return (
    <>
      {line(
        <>
          {depth > 0 ? toggle('▾', 'json-fold') : null}
          {key}
          {opening}
        </>,
      )}
      {entries.map(([childName, child], index) => (
        <JsonNode
          // Entries are positional within one example.
          key={childName ?? index}
          value={child}
          name={childName}
          fields={inner}
          depth={depth + 1}
          last={index === entries.length - 1}
        />
      ))}
      <div className="json-line" style={indent}>
        <span>
          {closing}
          {comma}
        </span>
      </div>
    </>
  );
}

export function FieldDetail({ field }: { field: Field }) {
  return (
    <div className="field-detail">
      <div className="flex gap-3">
        <code>{field.type}</code>
        <span className={field.required ? 'text-[var(--danger)]' : 'text-[var(--dim)]'}>
          {field.required ? 'required' : 'optional'}
        </span>
      </div>
      {field.description === '' ? (
        <p className="text-[var(--dim)]">No description.</p>
      ) : (
        <Markdown text={field.description} />
      )}
      {field.values.length > 0 ? (
        <p className="mt-1">
          One of: <code>{field.values.join(', ')}</code>
        </p>
      ) : null}
      {field.constraints.map(([name, value]) => (
        <p key={name}>
          <span className="text-[var(--dim)]">{name}</span> <code>{value}</code>
        </p>
      ))}
    </div>
  );
}
