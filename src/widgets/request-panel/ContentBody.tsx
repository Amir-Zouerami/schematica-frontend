import type { Content } from '@/entities/api-document/model/types';
import type { JsonValue } from '@/shared/types/json';

import { CodeBlock } from '@/shared/ui/porcelain/CodeBlock';
import { FieldTable } from '@/widgets/request-panel/FieldTable';
import { JsonView } from '@/widgets/request-panel/JsonView';

/** A body as its example, or as the table of its fields. */
export function ContentBody(props: { content: Content; value: JsonValue; table: boolean }) {
  const { content, value, table } = props;
  if (table) return <FieldTable fields={content.fields} />;
  if (value !== null && typeof value === 'object') {
    return <JsonView value={value} fields={content.fields} />;
  }
  return (
    <CodeBlock code={typeof value === 'string' ? value : JSON.stringify(value)} language="json" />
  );
}

export function ExamplePicker(props: {
  names: readonly string[];
  selected: number;
  onSelect: (index: number) => void;
}) {
  if (props.names.length < 2) return null;
  return (
    <div className="toolbar">
      <span className="text-sm text-[var(--dim)]">Examples</span>
      {props.names.map((name, index) => (
        <button
          key={name}
          type="button"
          className="chip"
          aria-pressed={index === props.selected}
          onClick={() => props.onSelect(index)}
        >
          <bdi>{name}</bdi>
        </button>
      ))}
    </div>
  );
}
