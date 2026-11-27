import type { Field } from '@/entities/api-document/model/types';
import type { JsonObject, JsonValue } from '@/shared/types/json';

import { asArray, asObject, asString, asText, isObject } from '@/entities/api-document/model/json';

/* Everything here expects a resolved schema (see `resolveSchema`). */

function typeNames(schema: JsonObject): string[] {
  const type = schema['type'];
  if (typeof type === 'string') return [type];
  return asArray(type).filter((name): name is string => typeof name === 'string');
}

export function typeLabel(schema: JsonObject): string {
  const alternatives = [...asArray(schema['oneOf']), ...asArray(schema['anyOf'])].map(asObject);
  if (alternatives.length > 0) return [...new Set(alternatives.map(typeLabel))].join(' | ');
  const names = typeNames(schema);
  if (names.includes('array') || schema['items'] !== undefined) {
    const items = asObject(schema['items']);
    return `${Object.keys(items).length === 0 ? 'any' : typeLabel(items)}[]`;
  }
  if (names.length > 1) return names.join(' | ');
  const type = names[0] ?? (schema['properties'] === undefined ? 'any' : 'object');
  const format = asString(schema['format']);
  return format === '' ? type : `${type} (${format})`;
}

const constraintKeys = [
  'default',
  'example',
  'pattern',
  'minLength',
  'maxLength',
  'minimum',
  'maximum',
  'minItems',
  'maxItems',
  'readOnly',
  'writeOnly',
  'deprecated',
] as const;

/** The object whose properties describe this schema: itself, or the items of a list. */
function shapeOf(schema: JsonObject): JsonObject {
  if (schema['items'] !== undefined) return shapeOf(asObject(schema['items']));
  if (schema['properties'] !== undefined) return schema;
  const [first] = [...asArray(schema['oneOf']), ...asArray(schema['anyOf'])]
    .map(asObject)
    .filter((candidate) => candidate['properties'] !== undefined);
  return first ?? schema;
}

export function fieldsOf(schema: JsonObject): Field[] {
  const shape = shapeOf(schema);
  const required = new Set(asArray(shape['required']));
  return Object.entries(asObject(shape['properties'])).map(([name, value]) => {
    const property = asObject(value);
    const leaf = property['items'] === undefined ? property : asObject(property['items']);
    return {
      name,
      type: typeLabel(property),
      required: required.has(name),
      description: asString(property['description'], asString(leaf['description'])),
      values: asArray(leaf['enum']).map(asText),
      constraints: constraintKeys.flatMap((key) => {
        const constraint = property[key];
        return constraint === undefined ? [] : [[key, asText(constraint)] as const];
      }),
      children: fieldsOf(property),
    };
  });
}

const formatExamples: Readonly<Record<string, string>> = {
  date: '2026-03-15',
  'date-time': '2026-03-15T09:30:00Z',
  email: 'user@example.com',
  uuid: '3f0c1b9e-6b1a-4f7e-9d2a-5c8e1f4a7b21',
  uri: 'https://example.com',
  url: 'https://example.com',
  password: 'correct-horse-battery',
  int64: '1',
};

/** The value a schema itself offers as an illustration, if it offers one. */
function declaredExample(schema: JsonObject): JsonValue | undefined {
  if (schema['example'] !== undefined) return schema['example'];
  const [first] = asArray(schema['examples']);
  if (first !== undefined) return first;
  if (schema['const'] !== undefined) return schema['const'];
  if (schema['default'] !== undefined) return schema['default'];
  return asArray(schema['enum'])[0];
}

/** A readable example for a schema, used when nobody wrote one. */
export function exampleOf(schema: JsonObject, name = 'value', depth = 0): JsonValue {
  const declared = declaredExample(schema);
  if (declared !== undefined) return declared;
  const [alternative] = [...asArray(schema['oneOf']), ...asArray(schema['anyOf'])];
  if (isObject(alternative)) return exampleOf(alternative, name, depth);
  const type = typeNames(schema).find((candidate) => candidate !== 'null');

  if (type === 'array' || schema['items'] !== undefined) {
    return depth > 6 ? [] : [exampleOf(asObject(schema['items']), name, depth + 1)];
  }
  if (type === 'object' || schema['properties'] !== undefined) {
    if (depth > 6) return {};
    return Object.fromEntries(
      Object.entries(asObject(schema['properties'])).map(([key, value]) => [
        key,
        exampleOf(asObject(value), key, depth + 1),
      ]),
    );
  }
  if (type === 'integer') return typeof schema['minimum'] === 'number' ? schema['minimum'] : 1;
  if (type === 'number') return typeof schema['minimum'] === 'number' ? schema['minimum'] : 1.5;
  if (type === 'boolean') return true;
  if (type === 'string') return formatExamples[asString(schema['format'])] ?? name;
  return null;
}
