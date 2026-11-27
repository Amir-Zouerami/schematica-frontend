import type { ApiRequest, Content, Parameter } from '@/entities/api-document/model/types';
import type { JsonObject, JsonValue } from '@/shared/types/json';

import { asArray, asObject, asString } from '@/entities/api-document/model/json';
import { typeLabel } from '@/entities/api-document/model/schema';
import { bodyText, buildCurl, type OutgoingRequest, requestUrl } from '@/shared/lib/curl/buildCurl';

export const bearerPlaceholder = 'Bearer <token>';

export interface HeaderRow {
  name: string;
  value: string;
  required: boolean;
  description: string;
}

/** The headers a caller has to send, including the ones implied by security. */
export function headersOf(request: ApiRequest): HeaderRow[] {
  const rows = request.parameters
    .filter((parameter) => parameter.location === 'header')
    .map(({ name, example, required, description }) => ({
      name,
      value: example,
      required,
      description,
    }));
  if (request.secured && !rows.some((row) => row.name.toLowerCase() === 'authorization')) {
    rows.unshift({
      name: 'Authorization',
      value: bearerPlaceholder,
      required: true,
      description: 'Needs a signed-in caller',
    });
  }
  return rows;
}

const at = (request: ApiRequest, location: Parameter['location']) =>
  request.parameters.filter((parameter) => parameter.location === location);

/** The concrete call a developer would make, with example values filled in. */
export function outgoing(
  request: ApiRequest,
  server: string,
  content: Content | null,
  body: JsonValue,
): OutgoingRequest {
  const path = request.path.replace(/\{([^{}]+)\}/g, (placeholder, name: string) => {
    const parameter = at(request, 'path').find((candidate) => candidate.name === name);
    return parameter === undefined ? placeholder : parameter.example;
  });
  return {
    method: request.method.toUpperCase(),
    server,
    path,
    // Optional parameters are listed in the UI but left out of the snippet.
    query: at(request, 'query')
      .filter((parameter) => parameter.required)
      .map(({ name, example }) => ({ name, value: example })),
    headers: headersOf(request).map(({ name, value }) => ({ name, value })),
    contentType: content?.contentType ?? null,
    body: content === null ? null : body,
  };
}

const literal = (value: JsonValue, indent: string) =>
  JSON.stringify(value, null, 2).split('\n').join(`\n${indent}`);

const record = (rows: readonly { name: string; value: string }[]) =>
  Object.fromEntries(rows.map(({ name, value }) => [name, value]));

function headersWithType(call: OutgoingRequest) {
  const multipart = call.contentType === 'multipart/form-data';
  return call.contentType === null || call.body === null || multipart
    ? call.headers
    : [...call.headers, { name: 'Content-Type', value: call.contentType }];
}

export const curlSnippet = (call: OutgoingRequest) => buildCurl(call);

export function fetchSnippet(call: OutgoingRequest): string {
  const options = [`  method: '${call.method}',`];
  const headers = headersWithType(call);
  if (headers.length > 0) options.push(`  headers: ${literal(record(headers), '  ')},`);
  if (call.body !== null) {
    const json = call.contentType?.includes('json') === true && typeof call.body !== 'string';
    options.push(
      json
        ? `  body: JSON.stringify(${literal(call.body, '  ')}),`
        : `  body: ${JSON.stringify(bodyText(call.body, call.contentType))},`,
    );
  }
  return [
    `const response = await fetch(${JSON.stringify(requestUrl(call))}, {`,
    ...options,
    '});',
    'const data = await response.json();',
  ].join('\n');
}

export function axiosSnippet(call: OutgoingRequest): string {
  const options = [
    `  method: '${call.method.toLowerCase()}',`,
    `  url: ${JSON.stringify(requestUrl({ ...call, query: [] }))},`,
  ];
  if (call.query.length > 0) options.push(`  params: ${literal(record(call.query), '  ')},`);
  const headers = headersWithType(call);
  if (headers.length > 0) options.push(`  headers: ${literal(record(headers), '  ')},`);
  if (call.body !== null) options.push(`  data: ${literal(call.body, '  ')},`);
  return ['const { data } = await axios({', ...options, '});'].join('\n');
}

const identifier = /^[\p{L}_$][\p{L}\p{N}_$]*$/u;
const key = (name: string) => (identifier.test(name) ? name : JSON.stringify(name));

function typeScriptType(schema: JsonObject, indent: string): string {
  const values = asArray(schema['enum']);
  if (values.length > 0) return values.map((value) => JSON.stringify(value)).join(' | ');
  const alternatives = [...asArray(schema['oneOf']), ...asArray(schema['anyOf'])];
  if (alternatives.length > 0) {
    return alternatives.map((entry) => typeScriptType(asObject(entry), indent)).join(' | ');
  }
  const types = Array.isArray(schema['type']) ? asArray(schema['type']) : [schema['type']];
  if (types.includes('array') || schema['items'] !== undefined) {
    const inner = typeScriptType(asObject(schema['items']), indent);
    return inner.includes(' | ') ? `(${inner})[]` : `${inner}[]`;
  }
  if (schema['properties'] !== undefined) return typeScriptObject(schema, indent);
  const names = types.map((type) => {
    if (type === 'integer' || type === 'number') return 'number';
    if (type === 'string') return asString(schema['format']) === 'binary' ? 'Blob' : 'string';
    if (type === 'boolean' || type === 'null') return type;
    return type === 'object' ? 'Record<string, unknown>' : 'unknown';
  });
  return [...new Set(names)].join(' | ');
}

function typeScriptObject(schema: JsonObject, indent: string): string {
  const required = new Set(asArray(schema['required']));
  const inner = `${indent}  `;
  const lines = Object.entries(asObject(schema['properties'])).map(
    ([name, value]) =>
      `${inner}${key(name)}${required.has(name) ? '' : '?'}: ${typeScriptType(asObject(value), inner)};`,
  );
  return lines.length === 0 ? 'Record<string, unknown>' : `{\n${lines.join('\n')}\n${indent}}`;
}

export function declaration(name: string, schema: JsonObject): string {
  const type = typeScriptType(schema, '');
  return type.startsWith('{') ? `interface ${name} ${type}` : `type ${name} = ${type};`;
}

function parameterInterface(name: string, parameters: readonly Parameter[]): string {
  const lines = parameters.map((parameter) => {
    const base = typeLabel({ type: parameter.type.replace(/ \(.*$/, '') });
    const type =
      parameter.values.length > 0
        ? parameter.values.map((value) => JSON.stringify(value)).join(' | ')
        : base === 'integer' || base === 'number'
          ? 'number'
          : base === 'boolean'
            ? 'boolean'
            : base.endsWith('[]')
              ? 'string[]'
              : 'string';
    return `  ${key(parameter.name)}${parameter.required ? '' : '?'}: ${type};`;
  });
  return lines.length === 0 ? '' : `interface ${name} {\n${lines.join('\n')}\n}`;
}

/** Types for everything a caller sends. */
export function requestTypesSnippet(request: ApiRequest, content: Content | null): string {
  const parts = [
    parameterInterface('PathParams', at(request, 'path')),
    parameterInterface('Query', at(request, 'query')),
    parameterInterface('Headers', at(request, 'header')),
    content?.schema ? declaration('RequestBody', content.schema) : '',
  ].filter((part) => part !== '');
  return parts.length > 0 ? parts.join('\n\n') : '// This request sends no parameters and no body.';
}

/** The schema as written, without the marker added while following references. */
export function schemaSnippet(schema: JsonObject): string {
  return JSON.stringify(
    schema,
    (name, value: unknown) => (name === 'x-ref-name' ? undefined : value),
    2,
  );
}

export function requestSchemaSnippet(request: ApiRequest, content: Content | null): string {
  if (content?.schema) return schemaSnippet(content.schema);
  return JSON.stringify(
    {
      parameters: request.parameters.map(({ name, location, required, type }) => ({
        name,
        in: location,
        required,
        type,
      })),
    },
    null,
    2,
  );
}
