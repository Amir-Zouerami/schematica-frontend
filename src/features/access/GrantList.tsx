import type { ReactNode } from 'react';

import { X } from 'lucide-react';

interface Option {
  id: string;
  label: string;
}

export interface GrantRow {
  id: string;
  /** Who it is. */
  content: ReactNode;
  /** What goes next to the name, such as a role picker. */
  control?: ReactNode;
  label: string;
}

interface GrantListProps {
  title: string;
  hint: string;
  rows: readonly GrantRow[];
  /** Who can still be added. */
  options: readonly Option[];
  addLabel: string;
  disabled: boolean;
  onAdd: (id: string) => void;
  onRemove: (id: string) => void;
}

/** One part of the access list: who is on it, and a picker to add more. */
export function GrantList(props: GrantListProps) {
  return (
    <section>
      <h3 className="section-title !mb-1">{props.title}</h3>
      <p className="hint-text">{props.hint}</p>
      {props.rows.length === 0 ? <p className="hint-text py-2">Nobody.</p> : null}
      {props.rows.map((row) => (
        <div key={row.id} className="member">
          <span className="member-name flex items-center gap-2">{row.content}</span>
          {row.control}
          {props.disabled ? null : (
            <button
              type="button"
              className="icon-button"
              aria-label={`Remove ${row.label}`}
              onClick={() => props.onRemove(row.id)}
            >
              <X />
            </button>
          )}
        </div>
      ))}
      {props.disabled ? null : (
        <select
          className="control control-small mt-1 w-full"
          aria-label={props.addLabel}
          value=""
          onChange={(event) => {
            if (event.target.value !== '') props.onAdd(event.target.value);
          }}
        >
          <option value="">{props.addLabel}</option>
          {props.options.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>
      )}
    </section>
  );
}
