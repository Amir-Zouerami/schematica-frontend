import { useRef, useState } from 'react';

import type { CodeFieldHandle } from '@/shared/ui/code-field/types';

import { type ComponentSchema, schemaRef } from '@/entities/api-document/model/components';
import { CodeField } from '@/shared/ui/code-field/CodeField';

interface SchemaCodeAreaProps {
  label: string;
  value: string;
  rows: number;
  /** While the value is being saved. */
  readOnly?: boolean;
  /** Components that can be referred to. */
  components: readonly ComponentSchema[];
  onChange: (value: string) => void;
}

/** A JSON Schema text box: `#` offers the components to refer to, Ctrl+Shift+I tidies the JSON. */
export function SchemaCodeArea(props: SchemaCodeAreaProps) {
  const { value, components, onChange } = props;
  const area = useRef<CodeFieldHandle>(null);
  /** Where the `#` that opened the list was typed. */
  const [marker, setMarker] = useState<number | null>(null);

  const change = (next: string, caret: number) => {
    const typed = next.length === value.length + 1 && next[caret - 1] === '#';
    // A `#` right after a quote is part of a reference already being written by hand.
    setMarker(typed && next[caret - 2] !== '"' && components.length > 0 ? caret - 1 : null);
    onChange(next);
  };

  const insert = (name: string) => {
    if (marker === null) return;
    const reference = `{ "$ref": ${JSON.stringify(schemaRef(name))} }`;
    onChange(`${value.slice(0, marker)}${reference}${value.slice(marker + 1)}`);
    setMarker(null);
    area.current?.focus();
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape' && marker !== null) {
      event.preventDefault();
      event.stopPropagation();
      setMarker(null);
    }
    if (event.ctrlKey && event.shiftKey && event.key.toLowerCase() === 'i') {
      event.preventDefault();
      try {
        onChange(JSON.stringify(JSON.parse(value), null, 2));
      } catch {
        // Text that is not JSON yet is left as it is.
      }
    }
  };

  return (
    <>
      <CodeField
        ref={area}
        label={props.label}
        rows={props.rows}
        language="json"
        readOnly={props.readOnly === true}
        value={value}
        onChange={change}
        onKeyDown={onKeyDown}
      />
      {marker === null ? null : (
        <div className="mentions" role="listbox" aria-label="Insert schema ref">
          {components.map((component) => (
            <button
              key={component.name}
              type="button"
              role="option"
              aria-selected="false"
              className="picker-option items-center"
              onClick={() => insert(component.name)}
            >
              <bdi className="font-semibold">{component.name}</bdi>
              <span className="hint-text" dir="auto">
                {component.description}
              </span>
            </button>
          ))}
        </div>
      )}
      <small className="hint-text">Type # to insert a reference · Ctrl+Shift+I formats</small>
    </>
  );
}
