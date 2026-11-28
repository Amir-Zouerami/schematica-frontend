import type { JsonObject, JsonValue } from '@/shared/types/json';

import {
  draftId,
  type FieldKind,
  fieldKinds,
  type ShapeField,
} from '@/entities/api-document/draft/types';
import {
  asArray,
  asObject,
  asString,
  asText,
  isObject,
  member,
} from '@/entities/api-document/model/json';
import { dereference, refName, resolveSchema } from '@/entities/api-document/model/refs';

export const newField = (overrides: Partial<ShapeField> = {}): ShapeField => ({
  id: draftId(),
  name: '',
  kind: 'string',
  list: false,
  required: false,
  description: '',
  format: '',
  values: [],
  example: '',
  children: [],
  fixed: true,
  source: null,
  ...overrides,
});

/** Everything a person can change about a field, for telling whether it was touched. */
export function signature(field: ShapeField): string {
  const { name, kind, list, required, description, format, values, example, children } = field;
  return JSON.stringify([
    name,
    kind,
    list,
    required,
    description,
    format,
    values,
    example,
    children.map(signature),
  ]);
}

function kindOf(schema: JsonObject): FieldKind {
  const types = Array.isArray(schema['type']) ? schema['type'] : [schema['type']];
  const named = fieldKinds.find((kind) => kind !== 'null' && types.includes(kind));
  if (named !== undefined) return named;
  if (schema['properties'] !== undefined) return 'object';
  return types.includes('null') ? 'null' : 'any';
}

const isListSchema = (schema: JsonObject) =>
  schema['items'] !== undefined ||
  asArray(schema['type']).includes('array') ||
  schema['type'] === 'array';

/** Drops the bookkeeping added while references were followed. */
function withoutMarkers(schema: JsonObject): JsonObject {
  return Object.fromEntries(Object.entries(schema).filter(([key]) => key !== 'x-ref-name'));
}

/**
 * Reads the editable shape of an object schema. The raw schema is walked alongside the resolved one
 * so that an untouched field can be written back with its references intact.
 */
export function readShape(
  document: JsonObject,
  raw: JsonValue | undefined,
  depth = 0,
): ShapeField[] {
  if (depth > 6) return [];
  const resolved = resolveSchema(document, raw);
  const required = new Set(asArray(resolved['required']));
  // The same object as written, so that a property's own reference is not lost.
  const written = asObject(dereference(document, raw)['properties']);
  return Object.entries(asObject(resolved['properties'])).map(([name, value]) => {
    const property = asObject(value);
    const list = isListSchema(property);
    const leaf = list ? asObject(property['items']) : property;
    const declared = asObject(member(written, name) ?? withoutMarkers(property));
    const rawLeaf = list ? declared['items'] : declared;
    const field = newField({
      name,
      kind: kindOf(leaf),
      list,
      required: required.has(name),
      description: asString(property['description'], asString(leaf['description'])),
      format: asString(leaf['format']),
      values: asArray(leaf['enum']).map(asText),
      example: leaf['example'] === undefined ? '' : asText(leaf['example']),
      children: readShape(document, rawLeaf, depth + 1),
    });
    return { ...field, source: { schema: declared, signature: signature(field) } };
  });
}

export function componentOf(raw: JsonValue | undefined): string | null {
  const ref = asString(asObject(raw)['$ref']);
  return ref === '' ? null : refName(ref);
}

function typedValue(text: string, kind: FieldKind): JsonValue {
  if ((kind === 'integer' || kind === 'number') && text !== '' && !Number.isNaN(Number(text))) {
    return Number(text);
  }
  if (kind === 'boolean' && (text === 'true' || text === 'false')) return text === 'true';
  return text;
}

function fieldSchema(field: ShapeField): JsonObject {
  if (field.source !== null && field.source.signature === signature(field)) {
    return field.source.schema;
  }
  // Keywords the form has no control for, such as limits and patterns, are carried over.
  const previous = field.source?.schema ?? {};
  const kept = Object.fromEntries(
    Object.entries(field.list ? asObject(previous['items']) : previous).filter(
      ([key]) =>
        ![
          '$ref',
          'type',
          'format',
          'enum',
          'example',
          'description',
          'properties',
          'required',
          'items',
        ].includes(key),
    ),
  );
  const leaf: JsonObject =
    field.kind === 'object' ? { ...kept, ...shapeSchema(field.children) } : { ...kept };
  if (field.kind !== 'object' && field.kind !== 'any') leaf['type'] = field.kind;
  if (field.format !== '') leaf['format'] = field.format;
  if (field.values.length > 0)
    leaf['enum'] = field.values.map((value) => typedValue(value, field.kind));
  if (field.example !== '') leaf['example'] = typedValue(field.example, field.kind);
  const schema: JsonObject = field.list ? { type: 'array', items: leaf } : leaf;
  if (field.description !== '') schema['description'] = field.description;
  return schema;
}

export function shapeSchema(fields: readonly ShapeField[]): JsonObject {
  const named = fields.filter((field) => field.name.trim() !== '');
  const required = named.filter((field) => field.required).map((field) => field.name);
  return {
    type: 'object',
    ...(required.length > 0 ? { required } : {}),
    properties: Object.fromEntries(named.map((field) => [field.name, fieldSchema(field)])),
  };
}

const formats: readonly [RegExp, string][] = [
  [/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/, 'date-time'],
  [/^\d{4}-\d{2}-\d{2}$/, 'date'],
  [/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, 'uuid'],
  [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'email'],
];

function guess(value: JsonValue): Pick<ShapeField, 'kind' | 'list' | 'format'> {
  const list = Array.isArray(value);
  const leaf = Array.isArray(value) ? (value[0] ?? null) : value;
  if (isObject(leaf)) return { kind: 'object', list, format: '' };
  if (typeof leaf === 'number') {
    return { kind: Number.isInteger(leaf) ? 'integer' : 'number', list, format: '' };
  }
  if (typeof leaf === 'boolean') return { kind: 'boolean', list, format: '' };
  if (typeof leaf === 'string') {
    return { kind: 'string', list, format: formats.find(([test]) => test.test(leaf))?.[1] ?? '' };
  }
  return { kind: 'any', list, format: '' };
}

const asRecord = (value: JsonValue): JsonObject =>
  Array.isArray(value) ? asObject(value[0]) : asObject(value);

/**
 * Brings the shape up to date with an example. New names are added and guesses follow the example;
 * fields already decided by the document or a person stay as they are.
 */
export function inferShape(example: JsonValue, previous: readonly ShapeField[]): ShapeField[] {
  const sample = asRecord(example);
  const kept = previous.filter((field) => field.fixed || Object.hasOwn(sample, field.name));
  const updated = kept.map((field) => {
    const value = member(sample, field.name);
    if (value === undefined) return field;
    const next = field.fixed ? field : { ...field, ...guess(value) };
    if (next.kind !== 'object') return next;
    const children = inferShape(value, next.children);
    return children === next.children ? next : { ...next, children };
  });
  const added = Object.entries(sample)
    .filter(([name]) => !previous.some((field) => field.name === name))
    .map(([name, value]) => {
      const guessed = guess(value);
      return newField({
        name,
        ...guessed,
        children: guessed.kind === 'object' ? inferShape(value, []) : [],
        fixed: false,
      });
    });
  const unchanged =
    added.length === 0 &&
    updated.length === previous.length &&
    updated.every((field, index) => field === previous[index]);
  return unchanged ? (previous as ShapeField[]) : [...updated, ...added];
}
