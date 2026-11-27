import type { JsonObject, JsonValue } from '@/shared/types/json';

import { asArray, asObject, asString, asText, isObject } from '@/entities/api-document/model/json';
import { dereference, resolveSchema } from '@/entities/api-document/model/refs';
import { exampleOf, fieldsOf, typeLabel } from '@/entities/api-document/model/schema';
import {
  type ApiModel,
  type ApiRequest,
  type Content,
  type HttpMethod,
  httpMethods,
  type NamedExample,
  type Parameter,
  parameterLocations,
  type RequestBody,
  type RequestStatus,
  requestStatuses,
  type ResponseVariant,
} from '@/entities/api-document/model/types';

/** Where Schematica keeps what OpenAPI has no field for. */
export const statusExtension = 'x-schematica-status';
export const variantsExtension = 'x-schematica-variants';

export const requestKey = (method: string, path: string) => `${method} ${path}`;

function writtenExamples(document: JsonObject, media: JsonObject): NamedExample[] {
  const named = Object.entries(asObject(media['examples'])).flatMap(([name, entry]) => {
    const example = dereference(document, entry);
    const value = example['value'];
    return value === undefined ? [] : [{ name, value }];
  });
  if (named.length > 0) return named;
  return media['example'] === undefined ? [] : [{ name: 'Example', value: media['example'] }];
}

function readContent(
  contentType: string,
  schema: JsonObject | null,
  written: NamedExample[],
): Content {
  const generated = written.length === 0;
  return {
    contentType,
    schema,
    fields: schema === null ? [] : fieldsOf(schema),
    examples: generated
      ? [{ name: 'Example', value: schema === null ? null : exampleOf(schema) }]
      : written,
    generated,
  };
}

function readContents(document: JsonObject, holder: JsonObject): Content[] {
  return Object.entries(asObject(holder['content'])).map(([contentType, value]) => {
    const media = asObject(value);
    const schema = media['schema'] === undefined ? null : resolveSchema(document, media['schema']);
    return readContent(contentType, schema, writtenExamples(document, media));
  });
}

function readParameter(document: JsonObject, entry: JsonValue): Parameter[] {
  const raw = dereference(document, entry);
  const name = asString(raw['name']);
  const location = parameterLocations.find((candidate) => candidate === raw['in']);
  if (name === '' || location === undefined) return [];
  const schema = resolveSchema(document, raw['schema']);
  const leaf = schema['items'] === undefined ? schema : asObject(schema['items']);
  const [written] = writtenExamples(document, raw);
  return [
    {
      name,
      location,
      required: location === 'path' || raw['required'] === true,
      type: typeLabel(schema),
      values: asArray(leaf['enum']).map(asText),
      description: asString(raw['description'], asString(schema['description'])),
      example: asText(written?.value ?? exampleOf(schema, name)),
    },
  ];
}

function readParameters(document: JsonObject, pathItem: JsonObject, operation: JsonObject) {
  const merged = new Map<string, Parameter>();
  for (const entry of [...asArray(pathItem['parameters']), ...asArray(operation['parameters'])]) {
    for (const parameter of readParameter(document, entry)) {
      merged.set(`${parameter.location}:${parameter.name}`, parameter);
    }
  }
  return [...merged.values()];
}

function readBody(document: JsonObject, operation: JsonObject): RequestBody | null {
  if (!isObject(operation['requestBody'])) return null;
  const body = dereference(document, operation['requestBody']);
  return {
    required: body['required'] === true,
    description: asString(body['description']),
    contents: readContents(document, body),
  };
}

/** One entry per response, or one per named variant when a status code has several. */
function readResponse(document: JsonObject, status: string, entry: JsonValue): ResponseVariant[] {
  const response = dereference(document, entry);
  const contents = readContents(document, response);
  const variants = asArray(response[variantsExtension]).map(asObject);
  if (variants.length === 0) {
    return [
      { key: status, status, name: '', description: asString(response['description']), contents },
    ];
  }
  const content = asObject(response['content']);
  return variants.map((variant, index) => {
    const name = asString(variant['name']);
    const contentType = asString(variant['contentType']);
    const media = asObject(content[contentType]);
    const schema =
      variant['schema'] === undefined ? null : resolveSchema(document, variant['schema']);
    const examples = writtenExamples(document, media).filter((example) => example.name === name);
    return {
      key: `${status}:${index}`,
      status,
      name,
      description: asString(variant['description']),
      contents: contentType === '' ? [] : [readContent(contentType, schema, examples)],
    };
  });
}

function readStatus(operation: JsonObject): RequestStatus {
  if (operation['deprecated'] === true) return 'deprecated';
  const stored = requestStatuses.find((status) => status === operation[statusExtension]);
  return stored === undefined || stored === 'deprecated' ? 'published' : stored;
}

function isSecured(document: JsonObject, operation: JsonObject): boolean {
  const requirements = asArray(operation['security'] ?? document['security']);
  const optional = requirements.some((entry) => Object.keys(asObject(entry)).length === 0);
  return requirements.length > 0 && !optional;
}

function readRequest(
  document: JsonObject,
  path: string,
  method: HttpMethod,
  pathItem: JsonObject,
): ApiRequest {
  const operation = asObject(pathItem[method]);
  const summary = asString(operation['summary']);
  return {
    key: requestKey(method, path),
    method,
    path,
    summary: summary === '' ? `${method.toUpperCase()} ${path}` : summary,
    description: asString(operation['description']),
    tags: asArray(operation['tags']).filter((tag): tag is string => typeof tag === 'string'),
    status: readStatus(operation),
    secured: isSecured(document, operation),
    parameters: readParameters(document, pathItem, operation),
    body: readBody(document, operation),
    responses: Object.entries(asObject(operation['responses'])).flatMap(([status, entry]) =>
      readResponse(document, status, entry),
    ),
  };
}

export function readDocument(document: JsonObject): ApiModel {
  const info = asObject(document['info']);
  const requests = Object.entries(asObject(document['paths'])).flatMap(([path, value]) => {
    const pathItem = dereference(document, value);
    return httpMethods
      .filter((method) => isObject(pathItem[method]))
      .map((method) => readRequest(document, path, method, pathItem));
  });
  return {
    title: asString(info['title']),
    version: asString(info['version']),
    description: asString(info['description']),
    servers: asArray(document['servers']).flatMap((entry) => {
      const server = asObject(entry);
      const url = asString(server['url']);
      return url === '' ? [] : [{ url, description: asString(server['description']) }];
    }),
    requests,
  };
}

export interface TagGroup {
  tag: string;
  requests: ApiRequest[];
}

export const untagged = 'Other';

/** Requests grouped by tag in order of appearance. A request with two tags is listed under both. */
export function groupByTag(requests: readonly ApiRequest[]): TagGroup[] {
  const groups = new Map<string, ApiRequest[]>();
  for (const request of requests) {
    for (const tag of request.tags.length > 0 ? request.tags : [untagged]) {
      const group = groups.get(tag);
      if (group === undefined) groups.set(tag, [request]);
      else group.push(request);
    }
  }
  return [...groups].map(([tag, grouped]) => ({ tag, requests: grouped }));
}
