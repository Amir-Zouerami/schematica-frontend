import { ChevronDown, ChevronRight } from 'lucide-react';
import { Fragment, useState } from 'react';

import type { Field } from '@/entities/api-document/model/types';

/** The optional table view of a body's shape. */
export function FieldTable({ fields }: { fields: readonly Field[] }) {
  if (fields.length === 0) return <p className="empty">This body has no named fields.</p>;
  return (
    <table className="field-table">
      <thead>
        <tr>
          <th>Field</th>
          <th>Type</th>
          <th>Needed</th>
          <th>About</th>
        </tr>
      </thead>
      <tbody>
        <FieldRows fields={fields} depth={0} />
      </tbody>
    </table>
  );
}

function FieldRows({ fields, depth }: { fields: readonly Field[]; depth: number }) {
  return fields.map((field) => <FieldRow key={field.name} field={field} depth={depth} />);
}

function FieldRow({ field, depth }: { field: Field; depth: number }) {
  const [open, setOpen] = useState(false);
  const nested = field.children.length > 0;
  return (
    <Fragment>
      <tr>
        <td style={{ paddingInlineStart: 12 + depth * 18 }}>
          {nested ? (
            <button
              type="button"
              className="me-1 inline-block align-middle"
              aria-label={`${open ? 'Hide' : 'Show'} fields of ${field.name}`}
              aria-expanded={open}
              onClick={() => setOpen(!open)}
            >
              {open ? <ChevronDown className="size-3" /> : <ChevronRight className="size-3" />}
            </button>
          ) : null}
          <code dir="auto">{field.name}</code>
        </td>
        <td>
          <code className="font-normal text-[var(--dim)]">{field.type}</code>
        </td>
        <td>{field.required ? 'required' : '—'}</td>
        <td className="text-[var(--dim)]" dir="auto">
          {field.description}
        </td>
      </tr>
      {open ? <FieldRows fields={field.children} depth={depth + 1} /> : null}
    </Fragment>
  );
}
