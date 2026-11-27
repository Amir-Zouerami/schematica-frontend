import type {
  BodyDraft,
  ParameterDraft,
  RequestDraft,
  ShapeField,
} from '@/entities/api-document/draft/types';

import { readExample } from '@/entities/api-document/draft/writeOperation';
import { requestKey } from '@/entities/api-document/model/readDocument';

export const pathNames = (path: string) =>
  [...path.matchAll(/\{([^{}/]+)\}/g)].map((match) => (match[1] ?? '').trim());

const checks: Readonly<Record<string, [(value: string) => boolean, string]>> = {
  integer: [(v) => /^-?\d+$/.test(v), 'must be a whole number'],
  number: [(v) => !Number.isNaN(Number(v)), 'must be a number'],
  boolean: [(v) => v === 'true' || v === 'false', 'must be true or false'],
  'string (uuid)': [
    (v) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v),
    'is not a UUID',
  ],
  'string (date)': [(v) => /^\d{4}-\d{2}-\d{2}$/.test(v), 'must look like 2026-03-15'],
  'string (date-time)': [
    (v) => /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(v),
    'must look like 2026-03-15T09:30:00Z',
  ],
};

export function exampleProblem(parameter: ParameterDraft): string | null {
  const value = parameter.example.trim();
  if (value === '') return null;
  if (parameter.values.length > 0 && !parameter.values.includes(value)) {
    return 'is not one of the allowed values';
  }
  const check = checks[parameter.type.replace(/ \(int(32|64)\)$/, '')];
  return check === undefined || check[0](value) ? null : check[1];
}

export function pathProblem(path: string): string | null {
  if (!path.startsWith('/')) return 'The path must start with /.';
  if (/\s/.test(path)) return 'The path cannot contain spaces.';
  if (/[{}]/.test(path.replace(/\{[^{}/]+\}/g, ''))) {
    return 'A { or } in the path is not closed or is empty.';
  }
  const names = pathNames(path);
  if (new Set(names).size !== names.length) return 'The same path parameter is written twice.';
  return null;
}

function shapeProblem(fields: readonly ShapeField[], where: string): string | null {
  const names = fields.map((field) => field.name.trim());
  if (names.includes('')) return `A field in ${where} has no name.`;
  const twice = names.find((name, index) => names.indexOf(name) !== index);
  if (twice !== undefined) return `“${twice}” appears twice in ${where}.`;
  for (const field of fields) {
    const inner = field.kind === 'object' ? shapeProblem(field.children, where) : null;
    if (inner !== null) return inner;
  }
  return null;
}

export function textProblem(text: string, contentType: string): string | null {
  try {
    readExample(text, contentType);
    return null;
  } catch (error) {
    return `Not valid JSON: ${error instanceof Error ? error.message : 'unreadable'}`;
  }
}

function bodyProblem(body: BodyDraft | null, where: string): string | null {
  if (body === null) return null;
  for (const example of body.examples) {
    if (textProblem(example.text, body.contentType) !== null) {
      return `“${example.name}” in ${where} is not valid JSON.`;
    }
  }
  const names = body.examples.map((example) => example.name.trim());
  if (new Set(names).size !== names.length) return `Two examples in ${where} have the same name.`;
  return shapeProblem(body.shape, where);
}

export interface DraftProblem {
  message: string;
  tab: 'request' | 'responses';
  responseId?: string;
}

/** The first thing that stops a draft from being saved, or null when it can be. */
export function findProblem(
  draft: RequestDraft,
  /** Keys of the other requests in the document. */
  taken: ReadonlySet<string>,
): DraftProblem | null {
  const request = (message: string): DraftProblem => ({ message, tab: 'request' });
  const path = draft.path.trim();
  const invalidPath = pathProblem(path);
  if (invalidPath !== null) return request(invalidPath);
  if (taken.has(requestKey(draft.method, path))) {
    return request(`${draft.method.toUpperCase()} ${path} already exists.`);
  }
  for (const parameter of draft.parameters) {
    if (parameter.name.trim() === '') continue;
    const label = parameter.location === 'path' ? `{${parameter.name}}` : parameter.name;
    if (parameter.type === '') return request(`Choose a type for ${label}.`);
    const problem = exampleProblem(parameter);
    if (problem !== null) return request(`The example of ${label} ${problem}.`);
  }
  const body = bodyProblem(draft.body, 'the request body');
  if (body !== null) return request(body);

  if (draft.responses.length === 0) {
    return { message: 'Describe at least one response.', tab: 'responses' };
  }
  for (const response of draft.responses) {
    const fail = (message: string): DraftProblem => ({
      message,
      tab: 'responses',
      responseId: response.id,
    });
    const status = response.status.trim();
    if (!/^[1-5]\d\d$|^default$/.test(status)) {
      return fail('Every response needs a status code such as 200.');
    }
    const siblings = draft.responses.filter((other) => other.status.trim() === status);
    const name = response.name.trim();
    if (siblings.length > 1) {
      if (name === '') {
        return fail(`There are several ${status} responses, so give each one a name.`);
      }
      if (siblings.filter((other) => other.name.trim() === name).length > 1) {
        return fail(`Two ${status} responses are both called “${name}”.`);
      }
    }
    if ((siblings.length > 1 || name !== '') && (response.body?.examples.length ?? 0) > 1) {
      return fail('A named response takes one example. Add another response for the others.');
    }
    const invalid = bodyProblem(response.body, `the ${status} response`);
    if (invalid !== null) return fail(invalid);
  }
  return null;
}
