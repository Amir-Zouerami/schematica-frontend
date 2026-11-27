import type { ComponentSchema } from '@/entities/api-document/model/components';

import { asObject } from '@/entities/api-document/model/json';
import { isJsonValue, type JsonObject } from '@/shared/types/json';

export interface SchemaForm {
  /** Null while creating. */
  original: string | null;
  name: string;
  description: string;
  text: string;
}

const template = {
  type: 'object',
  properties: { id: { type: 'string', format: 'uuid' } },
  required: ['id'],
};

export const newSchemaForm = (): SchemaForm => ({
  original: null,
  name: '',
  description: '',
  text: JSON.stringify(template, null, 2),
});

export function schemaFormOf({ name, description, schema }: ComponentSchema): SchemaForm {
  const body = Object.fromEntries(Object.entries(schema).filter(([key]) => key !== 'description'));
  return { original: name, name, description, text: JSON.stringify(body, null, 2) };
}

/** The component to write, or the reason it cannot be written yet. */
export function readSchemaForm(form: SchemaForm): { name: string; schema: JsonObject } {
  const name = form.name.trim();
  if (!/^[\p{L}\p{M}\p{N}._\-‌]+$/u.test(name)) {
    throw new Error('A name may use letters, numbers, dots, hyphens and underscores.');
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(form.text);
  } catch {
    throw new Error('The schema is not valid JSON.');
  }
  if (
    typeof parsed !== 'object' ||
    parsed === null ||
    Array.isArray(parsed) ||
    !isJsonValue(parsed)
  ) {
    throw new Error('A schema is a JSON object.');
  }
  const description = form.description.trim();
  return {
    name,
    schema: { ...asObject(parsed), ...(description === '' ? {} : { description }) },
  };
}
