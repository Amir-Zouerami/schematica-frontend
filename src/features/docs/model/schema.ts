import { z } from 'zod';

/** The part of a JSON Schema that the docs viewer displays. */
export interface SchemaNode {
  $ref?: string | undefined;
  type?: string | string[] | undefined;
  format?: string | undefined;
  description?: string | undefined;
  nullable?: boolean | undefined;
  deprecated?: boolean | undefined;
  readOnly?: boolean | undefined;
  writeOnly?: boolean | undefined;
  enum?: unknown[] | undefined;
  const?: unknown;
  default?: unknown;
  example?: unknown;
  pattern?: string | undefined;
  minLength?: number | undefined;
  maxLength?: number | undefined;
  minimum?: number | undefined;
  maximum?: number | undefined;
  minItems?: number | undefined;
  maxItems?: number | undefined;
  required?: string[] | undefined;
  properties?: Record<string, SchemaNode> | undefined;
  items?: SchemaNode | undefined;
  additionalProperties?: SchemaNode | boolean | undefined;
  allOf?: SchemaNode[] | undefined;
  anyOf?: SchemaNode[] | undefined;
  oneOf?: SchemaNode[] | undefined;
}

/** A malformed keyword is dropped on its own, so one mistake never hides the whole schema. */
function lenient<T>(schema: z.ZodType<T>) {
  return schema.optional().catch(undefined);
}

const nodeSchema: z.ZodType<SchemaNode> = z.lazy(() =>
  z.object({
    $ref: lenient(z.string()),
    type: lenient(z.union([z.string(), z.array(z.string())])),
    format: lenient(z.string()),
    description: lenient(z.string()),
    nullable: lenient(z.boolean()),
    deprecated: lenient(z.boolean()),
    readOnly: lenient(z.boolean()),
    writeOnly: lenient(z.boolean()),
    enum: lenient(z.array(z.unknown())),
    const: z.unknown().optional(),
    default: z.unknown().optional(),
    example: z.unknown().optional(),
    pattern: lenient(z.string()),
    minLength: lenient(z.number()),
    maxLength: lenient(z.number()),
    minimum: lenient(z.number()),
    maximum: lenient(z.number()),
    minItems: lenient(z.number()),
    maxItems: lenient(z.number()),
    required: lenient(z.array(z.string())),
    properties: lenient(z.record(z.string(), childSchema)),
    items: lenient(childSchema),
    additionalProperties: lenient(z.union([z.boolean(), childSchema])),
    allOf: lenient(z.array(childSchema)),
    anyOf: lenient(z.array(childSchema)),
    oneOf: lenient(z.array(childSchema)),
  }),
);

const childSchema: z.ZodType<SchemaNode> = z.lazy(() => nodeSchema.catch({}));

export function parseSchema(value: unknown): SchemaNode {
  return childSchema.parse(value);
}

export const componentKinds = ['schemas', 'requestBodies', 'responses'] as const;
export type ComponentKind = (typeof componentKinds)[number];

export interface ComponentRef {
  kind: ComponentKind;
  name: string;
}

/** Only references into this document's components can be followed. */
export function parseComponentRef(ref: string): ComponentRef | null {
  const [hash, root, section, encodedName, ...rest] = ref.split('/');
  const kind = componentKinds.find((candidate) => candidate === section);
  if (hash !== '#' || root !== 'components' || kind === undefined) return null;
  if (encodedName === undefined || rest.length > 0) return null;
  return { kind, name: encodedName.replaceAll('~1', '/').replaceAll('~0', '~') };
}

export function typeLabel(schema: SchemaNode): string {
  if (schema.$ref !== undefined) return parseComponentRef(schema.$ref)?.name ?? schema.$ref;
  const alternatives = schema.oneOf ?? schema.anyOf;
  if (alternatives !== undefined) return alternatives.map(typeLabel).join(' | ');
  if (schema.allOf !== undefined) return schema.allOf.map(typeLabel).join(' & ');
  if (Array.isArray(schema.type)) return schema.type.join(' | ');
  if (schema.type === 'array' || schema.items !== undefined) {
    return `${schema.items === undefined ? 'any' : typeLabel(schema.items)}[]`;
  }
  const type = schema.type ?? (schema.properties === undefined ? 'any' : 'object');
  return schema.format === undefined ? type : `${type} (${schema.format})`;
}

/** Whether there is structure below this node beyond what its one-line label already says. */
export function isExpandable(schema: SchemaNode): boolean {
  if (schema.$ref !== undefined) return parseComponentRef(schema.$ref) !== null;
  if (schema.items !== undefined) return isExpandable(schema.items);
  return (
    Object.keys(schema.properties ?? {}).length > 0 ||
    typeof schema.additionalProperties === 'object' ||
    [schema.allOf, schema.anyOf, schema.oneOf].some((group) => group?.some(isExpandable) === true)
  );
}

export interface MediaExample {
  name: string;
  value: unknown;
}

export interface MediaContent {
  mediaType: string;
  schema: SchemaNode | null;
  examples: MediaExample[];
}

const recordSchema = z.record(z.string(), z.unknown());

function readRecord(value: unknown): Record<string, unknown> {
  const parsed = recordSchema.safeParse(value);
  return parsed.success ? parsed.data : {};
}

/** Reads the `content` map shared by request bodies and responses. */
export function parseContent(holder: unknown): MediaContent[] {
  return Object.entries(readRecord(readRecord(holder)['content'])).map(([mediaType, value]) => {
    const media = readRecord(value);
    const single = 'example' in media ? [{ name: 'example', value: media['example'] }] : [];
    const named = Object.entries(readRecord(media['examples'])).map(([name, example]) => {
      const body = readRecord(example);
      return { name, value: 'value' in body ? body['value'] : example };
    });
    return {
      mediaType,
      schema: 'schema' in media ? parseSchema(media['schema']) : null,
      examples: [...single, ...named],
    };
  });
}

export function formatValue(value: unknown): string {
  return typeof value === 'string' ? value : (JSON.stringify(value, null, 2) ?? '');
}
