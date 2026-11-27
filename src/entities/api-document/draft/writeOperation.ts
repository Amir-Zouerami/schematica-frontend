import type {
  BodyDraft,
  ParameterDraft,
  RequestDraft,
  ResponseDraft,
} from '@/entities/api-document/draft/types';

import { isJsonType, rawOperationOf } from '@/entities/api-document/draft/readDraft';
import { shapeSchema } from '@/entities/api-document/draft/shape';
import { schemaRef } from '@/entities/api-document/model/components';
import { asArray, asObject, asString } from '@/entities/api-document/model/json';
import { statusTexts } from '@/entities/api-document/model/labels';
import { statusExtension, variantsExtension } from '@/entities/api-document/model/readDocument';
import { dereference } from '@/entities/api-document/model/refs';
import { isJsonValue, type JsonObject, type JsonValue } from '@/shared/types/json';

/** Compares drafts while ignoring the ids and bookkeeping that never reach the document. */
export function same(a: unknown, b: unknown): boolean {
  const strip = (key: string, value: unknown) =>
    key === 'id' || key === 'source' || key === 'fixed' ? undefined : value;
  return JSON.stringify(a, strip) === JSON.stringify(b, strip);
}

export function readExample(text: string, contentType: string): JsonValue | undefined {
  if (text.trim() === '') return undefined;
  if (!isJsonType(contentType)) return text;
  const parsed: unknown = JSON.parse(text);
  return isJsonValue(parsed) ? parsed : text;
}

const without = (value: JsonObject, ...keys: string[]): JsonObject =>
  Object.fromEntries(Object.entries(value).filter(([key]) => !keys.includes(key)));

/** The schema a body stands for: a reference while it is a component, its own shape otherwise. */
export function bodySchema(body: BodyDraft): JsonObject {
  const item =
    body.component === null ? shapeSchema(body.shape) : { $ref: schemaRef(body.component) };
  return body.list ? { type: 'array', items: item } : item;
}

const describesSomething = (body: BodyDraft) => body.component !== null || body.shape.length > 0;

const shapeUnchanged = (body: BodyDraft, before: BodyDraft | null) =>
  before !== null &&
  same([body.shape, body.list, body.component], [before.shape, before.list, before.component]);

function writtenExamples(body: BodyDraft): [string, JsonValue][] {
  return body.examples.flatMap((example, index) => {
    const value = readExample(example.text, body.contentType);
    const name = example.name.trim() || `Example ${index + 1}`;
    return value === undefined ? [] : [[name, value] as [string, JsonValue]];
  });
}

/** One media type object, keeping whatever the form did not touch. */
function writeMedia(previous: JsonObject, body: BodyDraft, before: BodyDraft | null): JsonObject {
  let media = previous;
  if (!shapeUnchanged(body, before)) {
    media = { ...media, ...(describesSomething(body) ? { schema: bodySchema(body) } : {}) };
  }
  if (before !== null && same(body.examples, before.examples)) return media;
  const examples = writtenExamples(body);
  media = without(media, 'example', 'examples');
  const [first] = examples;
  if (first === undefined) return media;
  if (examples.length === 1 && first[0] === 'Example') return { ...media, example: first[1] };
  return {
    ...media,
    examples: Object.fromEntries(examples.map(([name, value]) => [name, { value }])),
  };
}

function writeContent(holder: JsonObject, body: BodyDraft, before: BodyDraft | null): JsonObject {
  const content = asObject(holder['content']);
  const previousType = before?.contentType ?? body.contentType;
  const media = writeMedia(asObject(content[previousType]), body, before);
  return {
    ...(previousType === body.contentType ? content : without(content, previousType)),
    [body.contentType]: media,
  };
}

function writeRequestBody(
  document: JsonObject,
  previous: JsonValue | undefined,
  body: BodyDraft,
  before: BodyDraft | null,
): JsonObject {
  const holder = dereference(document, previous);
  const result: JsonObject = {
    ...without(holder, 'description', 'required'),
    content: writeContent(holder, body, before),
  };
  if (body.description !== '') result['description'] = body.description;
  if (body.required) result['required'] = true;
  return result;
}

const describe = (response: ResponseDraft) =>
  response.description || statusTexts[response.status] || 'Response';

/** Several named answers for one status code, or a single named one. */
function writeVariants(previous: JsonObject, variants: readonly ResponseDraft[]): JsonObject {
  const media = new Map<string, { schemas: JsonObject[]; examples: JsonObject }>();
  const meta = variants.map((variant) => {
    const name = variant.name.trim();
    if (variant.body === null) {
      return { name, description: variant.description, contentType: '' };
    }
    const { contentType } = variant.body;
    const entry = media.get(contentType) ?? { schemas: [], examples: {} };
    media.set(contentType, entry);
    const schema = describesSomething(variant.body) ? bodySchema(variant.body) : null;
    if (schema !== null) entry.schemas.push(schema);
    const [first] = writtenExamples(variant.body);
    if (first !== undefined) entry.examples[name] = { summary: name, value: first[1] };
    return {
      name,
      description: variant.description,
      contentType,
      ...(schema === null ? {} : { schema }),
    };
  });
  const content: JsonObject = {};
  for (const [contentType, { schemas, examples }] of media) {
    const distinct = [
      ...new Map(schemas.map((schema) => [JSON.stringify(schema), schema])).values(),
    ];
    const [only] = distinct;
    content[contentType] = {
      ...(only === undefined ? {} : { schema: distinct.length === 1 ? only : { oneOf: distinct } }),
      ...(Object.keys(examples).length > 0 ? { examples } : {}),
    };
  }
  return {
    ...without(previous, 'content', variantsExtension),
    description: variants.map((variant) => variant.name.trim()).join(' · '),
    ...(Object.keys(content).length > 0 ? { content } : {}),
    [variantsExtension]: meta,
  };
}

function writeResponses(
  document: JsonObject,
  previous: JsonObject,
  responses: readonly ResponseDraft[],
  before: readonly ResponseDraft[],
): JsonObject {
  const statuses = [...new Set(responses.map((response) => response.status.trim()))];
  return Object.fromEntries(
    statuses.map((status) => {
      const group = responses.filter((response) => response.status.trim() === status);
      const earlier = before.filter((response) => response.status === status);
      const original = previous[status];
      if (original !== undefined && same(group, earlier)) return [status, original];
      const holder = dereference(document, original);
      const [first] = group;
      if (first === undefined || group.length > 1 || first.name.trim() !== '') {
        return [status, writeVariants(holder, group)];
      }
      const base = without(holder, 'content', variantsExtension);
      const wasVariant = holder[variantsExtension] !== undefined;
      const content =
        first.body === null
          ? null
          : writeContent(
              wasVariant ? {} : holder,
              first.body,
              wasVariant ? null : (earlier[0]?.body ?? null),
            );
      return [
        status,
        { ...base, description: describe(first), ...(content === null ? {} : { content }) },
      ];
    }),
  );
}

function parameterSchema(type: string, values: readonly string[]): JsonObject {
  const list = type.endsWith('[]');
  const [, kind = 'string', format] = /^([a-z]+)(?: \(([^)]+)\))?/.exec(type) ?? [];
  const leaf: JsonObject = { type: kind };
  if (format !== undefined) leaf['format'] = format;
  if (values.length > 0) leaf['enum'] = [...values];
  return list ? { type: 'array', items: leaf } : leaf;
}

function writeParameter(
  previous: JsonObject,
  parameter: ParameterDraft,
  before: ParameterDraft | undefined,
): JsonObject {
  const result: JsonObject = {
    ...without(previous, 'description', 'required', 'example', 'examples'),
    name: parameter.name,
    in: parameter.location,
  };
  if (parameter.required || parameter.location === 'path') result['required'] = true;
  if (parameter.description !== '') result['description'] = parameter.description;
  const sameSchema =
    before !== undefined && same([parameter.type, parameter.values], [before.type, before.values]);
  if (!sameSchema || result['schema'] === undefined) {
    result['schema'] = parameterSchema(parameter.type, parameter.values);
  }
  if (parameter.example !== '') {
    const numeric =
      /^(integer|number)/.test(parameter.type) && !Number.isNaN(Number(parameter.example));
    result['example'] = numeric ? Number(parameter.example) : parameter.example;
  }
  return result;
}

function writeParameters(
  document: JsonObject,
  pathParameters: readonly JsonValue[],
  operationParameters: readonly JsonValue[],
  parameters: readonly ParameterDraft[],
  before: readonly ParameterDraft[],
): JsonValue[] {
  const keyOf = (value: JsonObject) => `${asString(value['in'])}:${asString(value['name'])}`;
  const find = (list: readonly JsonValue[], key: string) =>
    list.find((entry) => keyOf(dereference(document, entry)) === key);
  return parameters
    .filter((parameter) => parameter.name.trim() !== '')
    .flatMap((parameter) => {
      const earlier = before.find((candidate) => candidate.id === parameter.id);
      const key = `${earlier?.location ?? parameter.location}:${earlier?.name ?? parameter.name}`;
      const own = find(operationParameters, key);
      const shared = find(pathParameters, key);
      if (earlier !== undefined && same(parameter, earlier)) {
        if (own !== undefined) return [own];
        // Declared once for the whole path and left alone.
        if (shared !== undefined) return [];
      }
      return [writeParameter(dereference(document, own ?? shared), parameter, earlier)];
    });
}

function securityFor(document: JsonObject, secured: boolean): JsonValue[] | null {
  if (!secured) return [];
  if (asArray(document['security']).length > 0) return null;
  const [scheme] = Object.keys(asObject(asObject(document['components'])['securitySchemes']));
  return [{ [scheme ?? 'bearerAuth']: [] }];
}

export interface WriteInput {
  document: JsonObject;
  draft: RequestDraft;
  /** The draft as it was when editing began, with the operation it came from. */
  original: { draft: RequestDraft; method: string; path: string } | null;
}

/** The operation object to store. Whatever was not edited is written back exactly as it was. */
export function writeOperation({ document, draft, original }: WriteInput): JsonObject {
  const previous =
    original === null ? {} : rawOperationOf(document, original.method, original.path);
  const before = original?.draft ?? null;
  const changed = (read: (value: RequestDraft) => unknown) =>
    before === null || !same(read(draft), read(before));
  let operation: JsonObject = { ...previous };

  if (changed((value) => value.summary)) {
    operation = without(operation, 'summary');
    if (draft.summary !== '') operation['summary'] = draft.summary;
  }
  if (changed((value) => value.description)) {
    operation = without(operation, 'description');
    if (draft.description !== '') operation['description'] = draft.description;
  }
  if (changed((value) => value.tags)) {
    operation = without(operation, 'tags');
    if (draft.tags.length > 0) operation['tags'] = [...draft.tags];
  }
  if (changed((value) => value.status)) {
    operation = without(operation, 'deprecated', statusExtension);
    if (draft.status === 'deprecated') operation['deprecated'] = true;
    else if (draft.status !== 'published') operation[statusExtension] = draft.status;
  }
  if (before === null ? draft.secured : draft.secured !== before.secured) {
    const security = securityFor(document, draft.secured);
    operation = without(operation, 'security');
    if (security !== null) operation['security'] = security;
  }
  if (changed((value) => value.parameters)) {
    const pathItem = asObject(asObject(document['paths'])[original?.path ?? draft.path]);
    // Moving to another path leaves the path-level parameters behind, so they are copied.
    const staying = original !== null && original.path === draft.path;
    const parameters = writeParameters(
      document,
      staying ? asArray(pathItem['parameters']) : [],
      [...(staying ? [] : asArray(pathItem['parameters'])), ...asArray(previous['parameters'])],
      draft.parameters,
      before?.parameters ?? [],
    );
    operation = without(operation, 'parameters');
    if (parameters.length > 0) operation['parameters'] = parameters;
  } else if (original !== null && original.path !== draft.path) {
    const pathItem = asObject(asObject(document['paths'])[original.path]);
    const shared = asArray(pathItem['parameters']);
    if (shared.length > 0) {
      operation['parameters'] = [...shared, ...asArray(previous['parameters'])];
    }
  }
  if (changed((value) => value.body)) {
    operation = without(operation, 'requestBody');
    if (draft.body !== null) {
      operation['requestBody'] = writeRequestBody(
        document,
        previous['requestBody'],
        draft.body,
        before?.body ?? null,
      );
    }
  }
  if (changed((value) => value.responses)) {
    operation['responses'] = writeResponses(
      document,
      asObject(previous['responses']),
      draft.responses,
      before?.responses ?? [],
    );
  }
  return operation;
}
