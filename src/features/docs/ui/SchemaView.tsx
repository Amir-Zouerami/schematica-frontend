import { useQuery } from '@tanstack/react-query';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { useState } from 'react';

import { docsKeys, getComponent } from '@/features/docs/api/docsApi';
import {
  type ComponentRef,
  formatValue,
  isExpandable,
  parseComponentRef,
  parseSchema,
  type SchemaNode,
  typeLabel,
} from '@/features/docs/model/schema';
import { describeError } from '@/shared/api/errors';
import { Alert } from '@/shared/ui/alert';
import { Badge } from '@/shared/ui/badge';
import { Markdown } from '@/shared/ui/markdown';
import { Skeleton } from '@/shared/ui/skeleton';

interface SchemaViewProps {
  projectId: string;
  schema: SchemaNode;
}

/** A schema with its type, constraints and, one level at a time, its structure. */
export function SchemaView({ projectId, schema }: SchemaViewProps) {
  return (
    <div className="space-y-2 text-sm">
      <p className="font-mono text-xs text-muted-foreground">{typeLabel(schema)}</p>
      <SchemaNotes schema={schema} />
      <SchemaStructure projectId={projectId} schema={schema} />
    </div>
  );
}

function SchemaStructure({ projectId, schema }: SchemaViewProps) {
  if (schema.$ref !== undefined) {
    const ref = parseComponentRef(schema.$ref);
    return ref === null ? null : <ReferencedSchema projectId={projectId} componentRef={ref} />;
  }
  if (schema.items !== undefined) {
    return <SchemaStructure projectId={projectId} schema={schema.items} />;
  }

  const properties = Object.entries(schema.properties ?? {});
  const alternatives = [
    ...(schema.allOf ?? []),
    ...(schema.anyOf ?? []),
    ...(schema.oneOf ?? []),
  ].filter(isExpandable);
  const extra =
    typeof schema.additionalProperties === 'object' ? schema.additionalProperties : undefined;

  return (
    <>
      {properties.length > 0 ? (
        <ul className="divide-y rounded-xl border">
          {properties.map(([name, property]) => (
            <PropertyRow
              key={name}
              projectId={projectId}
              name={name}
              schema={property}
              required={schema.required?.includes(name) === true}
            />
          ))}
        </ul>
      ) : null}
      {extra !== undefined ? (
        <ul className="rounded-xl border">
          <PropertyRow
            projectId={projectId}
            name="additional properties"
            schema={extra}
            required={false}
          />
        </ul>
      ) : null}
      {alternatives.map((alternative, index) => (
        <div key={index} className="border-l-2 border-primary/40 pl-3">
          <SchemaView projectId={projectId} schema={alternative} />
        </div>
      ))}
    </>
  );
}

function ReferencedSchema({
  projectId,
  componentRef,
}: {
  projectId: string;
  componentRef: ComponentRef;
}) {
  const component = useQuery({
    queryKey: docsKeys.component(projectId, componentRef),
    queryFn: ({ signal }) => getComponent(projectId, componentRef, signal),
  });

  if (component.isError) return <Alert tone="danger">{describeError(component.error)}</Alert>;
  if (component.isPending) return <Skeleton className="h-16 rounded-xl" />;

  const schema = parseSchema(component.data);
  return (
    <>
      <SchemaNotes schema={schema} />
      <SchemaStructure projectId={projectId} schema={schema} />
    </>
  );
}

function PropertyRow({
  projectId,
  name,
  schema,
  required,
}: SchemaViewProps & { name: string; required: boolean }) {
  const [open, setOpen] = useState(false);
  const expandable = isExpandable(schema);
  const Chevron = open ? ChevronDown : ChevronRight;

  return (
    <li className="space-y-1.5 px-3 py-2">
      <div className="flex flex-wrap items-center gap-2">
        {expandable ? (
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
            className="flex items-center gap-1 font-mono font-medium hover:text-primary"
          >
            <Chevron className="size-3.5" />
            <bdi>{name}</bdi>
          </button>
        ) : (
          <bdi className="font-mono font-medium">{name}</bdi>
        )}
        <span className="font-mono text-xs text-muted-foreground">{typeLabel(schema)}</span>
        {required ? <Badge variant="outline">required</Badge> : null}
      </div>
      <SchemaNotes schema={schema} />
      {open ? (
        <div className="space-y-2 border-l-2 border-primary/40 pl-3">
          <SchemaStructure projectId={projectId} schema={schema} />
        </div>
      ) : null}
    </li>
  );
}

function constraintsOf(schema: SchemaNode): string[] {
  const limits: [string, unknown][] = [
    ['default', schema.default],
    ['const', schema.const],
    ['example', schema.example],
    ['pattern', schema.pattern],
    ['min length', schema.minLength],
    ['max length', schema.maxLength],
    ['minimum', schema.minimum],
    ['maximum', schema.maximum],
    ['min items', schema.minItems],
    ['max items', schema.maxItems],
  ];
  return [
    ...(schema.enum === undefined ? [] : [`one of: ${schema.enum.map(formatValue).join(', ')}`]),
    ...limits
      .filter(([, value]) => value !== undefined)
      .map(([label, value]) => `${label}: ${formatValue(value)}`),
    ...(schema.nullable === true ? ['nullable'] : []),
    ...(schema.readOnly === true ? ['read only'] : []),
    ...(schema.writeOnly === true ? ['write only'] : []),
    ...(schema.deprecated === true ? ['deprecated'] : []),
  ];
}

function SchemaNotes({ schema }: { schema: SchemaNode }) {
  const constraints = constraintsOf(schema);
  return (
    <>
      {schema.description !== undefined ? (
        <Markdown className="text-xs text-muted-foreground" text={schema.description} />
      ) : null}
      {constraints.length > 0 ? (
        <ul className="flex flex-wrap gap-1.5">
          {constraints.map((constraint) => (
            <li key={constraint} className="rounded-md bg-muted px-1.5 py-0.5 text-xs" dir="auto">
              {constraint}
            </li>
          ))}
        </ul>
      ) : null}
    </>
  );
}
