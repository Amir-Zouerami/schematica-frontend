import type { ApiRequest, Parameter } from '@/entities/api-document/model/types';
import type { JsonObject, JsonValue } from '@/shared/types/json';

import { componentOf, readShape } from '@/entities/api-document/draft/shape';
import {
  type BodyDraft,
  draftId,
  type ParameterDraft,
  type RequestDraft,
  type ResponseDraft,
} from '@/entities/api-document/draft/types';
import { asArray, asObject, asString } from '@/entities/api-document/model/json';
import { variantsExtension } from '@/entities/api-document/model/readDocument';
import { dereference, resolveSchema } from '@/entities/api-document/model/refs';

export const isJsonType = (contentType: string) => /json|form/.test(contentType);

export const exampleText = (value: JsonValue) =>
  typeof value === 'string' ? value : JSON.stringify(value, null, 2);

function readBody(
  document: JsonObject,
  contentType: string,
  media: JsonObject,
  schema: JsonValue | undefined,
  holder: { required: boolean; description: string },
  exampleNames: (name: string) => boolean = () => true,
): BodyDraft {
  const named = Object.entries(asObject(media['examples'])).flatMap(([name, entry]) => {
    const value = dereference(document, entry)['value'];
    return value === undefined || !exampleNames(name) ? [] : [{ name, value }];
  });
  const written =
    named.length > 0 || media['example'] === undefined
      ? named
      : [{ name: 'Example', value: media['example'] }];
  const resolved = resolveSchema(document, schema);
  const list = resolved['items'] !== undefined;
  return {
    contentType,
    required: holder.required,
    description: holder.description,
    examples: written.map(({ name, value }) => ({
      id: draftId(),
      name,
      text: exampleText(value),
    })),
    shape: readShape(document, list ? (asObject(schema)['items'] ?? resolved['items']) : schema),
    list,
    component: componentOf(list ? asObject(schema)['items'] : schema),
  };
}

function firstContent(holder: JsonObject): [string, JsonObject] | null {
  const [entry] = Object.entries(asObject(holder['content']));
  return entry === undefined ? null : [entry[0], asObject(entry[1])];
}

function readRequestBody(document: JsonObject, operation: JsonObject): BodyDraft | null {
  if (operation['requestBody'] === undefined) return null;
  const body = dereference(document, operation['requestBody']);
  const [contentType, media] = firstContent(body) ?? ['application/json', {}];
  return readBody(document, contentType, media, media['schema'], {
    required: body['required'] === true,
    description: asString(body['description']),
  });
}

function readResponses(document: JsonObject, operation: JsonObject): ResponseDraft[] {
  const holder = { required: false, description: '' };
  return Object.entries(asObject(operation['responses'])).flatMap(([status, entry]) => {
    const response = dereference(document, entry);
    const variants = asArray(response[variantsExtension]).map(asObject);
    if (variants.length === 0) {
      const content = firstContent(response);
      return [
        {
          id: draftId(),
          status,
          name: '',
          description: asString(response['description']),
          body:
            content === null
              ? null
              : readBody(document, content[0], content[1], content[1]['schema'], holder),
        },
      ];
    }
    return variants.map((variant) => {
      const name = asString(variant['name']);
      const contentType = asString(variant['contentType']);
      const media = asObject(asObject(response['content'])[contentType]);
      return {
        id: draftId(),
        status,
        name,
        description: asString(variant['description']),
        body:
          contentType === ''
            ? null
            : readBody(
                document,
                contentType,
                media,
                variant['schema'],
                holder,
                (example) => example === name,
              ),
      };
    });
  });
}

const toParameterDraft = (parameter: Parameter): ParameterDraft => ({
  id: draftId(),
  name: parameter.name,
  location: parameter.location,
  required: parameter.required,
  type: parameter.type,
  values: [...parameter.values],
  description: parameter.description,
  example: parameter.example,
});

export function rawOperationOf(document: JsonObject, method: string, path: string): JsonObject {
  return asObject(asObject(asObject(document['paths'])[path])[method]);
}

export function readDraft(document: JsonObject, request: ApiRequest): RequestDraft {
  const operation = rawOperationOf(document, request.method, request.path);
  return {
    method: request.method,
    path: request.path,
    summary: asString(operation['summary']),
    description: request.description,
    tags: [...request.tags],
    status: request.status,
    secured: request.secured,
    parameters: request.parameters.map(toParameterDraft),
    body: readRequestBody(document, operation),
    responses: readResponses(document, operation),
  };
}

export const emptyBody = (): BodyDraft => ({
  contentType: 'application/json',
  required: true,
  description: '',
  examples: [],
  shape: [],
  list: false,
  component: null,
});

export const emptyResponse = (status = '200'): ResponseDraft => ({
  id: draftId(),
  status,
  name: '',
  description: '',
  body: emptyBody(),
});

export const emptyDraft = (): RequestDraft => ({
  method: 'get',
  path: '/',
  summary: '',
  description: '',
  tags: [],
  status: 'draft',
  secured: false,
  parameters: [],
  body: null,
  responses: [emptyResponse()],
});
