import type { JsonObject, JsonValue } from '@/shared/types/json';

import { asObject, asString } from '@/entities/api-document/model/json';

export interface ComponentSchema {
  name: string;
  description: string;
  schema: JsonObject;
}

export const schemaRef = (name: string) =>
  `#/components/schemas/${name.replaceAll('~', '~0').replaceAll('/', '~1')}`;

export function componentSchemas(document: JsonObject): ComponentSchema[] {
  const schemas = asObject(asObject(document['components'])['schemas']);
  return Object.entries(schemas).map(([name, value]) => {
    const schema = asObject(value);
    return { name, description: asString(schema['description']), schema };
  });
}

function retarget(value: JsonValue, from: string, to: string): JsonValue {
  if (Array.isArray(value)) return value.map((item) => retarget(item, from, to));
  if (typeof value === 'string') {
    // Also reaches discriminator mappings and references into the schema, such as `…/properties/id`.
    if (value === from) return to;
    return value.startsWith(`${from}/`) ? `${to}${value.slice(from.length)}` : value;
  }
  if (typeof value !== 'object' || value === null) return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [key, retarget(item, from, to)]),
  );
}

/** Gives a component a new name and schema, moving every reference to it along. */
export function renameSchema(
  document: JsonObject,
  from: string,
  to: string,
  schema: JsonObject,
): JsonObject {
  const components = asObject(document['components']);
  const schemas = asObject(components['schemas']);
  if (Object.hasOwn(schemas, to)) throw new Error('A schema with this name already exists.');
  const renamed = Object.fromEntries(
    Object.entries(schemas).map(([name, value]) => (name === from ? [to, schema] : [name, value])),
  );
  const moved = { ...document, components: { ...components, schemas: renamed } };
  return asObject(retarget(moved, schemaRef(from), schemaRef(to)));
}
