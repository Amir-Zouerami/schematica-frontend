import { describe, expect, it } from 'vitest';

import type { JsonObject } from '@/shared/types/json';

import { groupByTag, readDocument } from '@/entities/api-document/model/readDocument';
import {
  axiosSnippet,
  fetchSnippet,
  outgoing,
  requestTypesSnippet,
} from '@/entities/api-document/model/snippets';

const document: JsonObject = {
  openapi: '3.1.0',
  info: { title: 'Galaxy', version: '1' },
  servers: [{ url: 'https://api.example.com' }],
  security: [{ bearer: [] }],
  paths: {
    '/planets/{id}': {
      parameters: [{ name: 'id', in: 'path', schema: { type: 'integer' } }],
      put: {
        summary: 'Replace a planet',
        tags: ['Planets', 'Admin'],
        'x-schematica-status': 'in_review',
        parameters: [{ $ref: '#/components/parameters/Verbose' }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/Planet' } } },
        },
        responses: {
          '200': { description: 'Saved' },
          '400': {
            description: 'Invalid',
            'x-schematica-variants': [
              { name: 'No name', description: 'name is missing', contentType: 'application/json' },
              {
                name: 'Too big',
                description: 'radius',
                contentType: 'application/json',
                schema: { type: 'object', properties: { max: { type: 'number' } } },
              },
            ],
            content: {
              'application/json': {
                examples: {
                  'No name': { value: { title: 'name required' } },
                  'Too big': { value: { max: 5 } },
                },
              },
            },
          },
        },
      },
    },
    '/planets': {
      get: {
        security: [],
        responses: {
          '200': {
            description: 'A page',
            content: {
              'application/json': {
                schema: {
                  $defs: { item: { $dynamicAnchor: 'item', $ref: '#/components/schemas/Planet' } },
                  allOf: [{ $ref: '#/components/schemas/Page' }],
                },
              },
            },
          },
        },
      },
    },
  },
  components: {
    parameters: { Verbose: { name: 'verbose', in: 'query', schema: { type: 'boolean' } } },
    schemas: {
      Planet: {
        type: 'object',
        required: ['name'],
        properties: {
          name: { type: 'string', description: 'Shown to people' },
          kind: { type: 'string', enum: ['rock', 'gas'] },
          moons: { type: 'array', items: { $ref: '#/components/schemas/Planet' } },
        },
      },
      Page: {
        type: 'object',
        $defs: { fallback: { $dynamicAnchor: 'item', type: 'object' } },
        properties: { data: { type: 'array', items: { $dynamicRef: '#item' } } },
      },
    },
  },
};

const model = readDocument(document);
const find = (key: string) => {
  const request = model.requests.find((candidate) => candidate.key === key);
  if (request === undefined) throw new Error(key);
  return request;
};

describe('readDocument', () => {
  it('merges path and operation parameters and follows references', () => {
    const request = find('put /planets/{id}');
    expect(request.parameters.map((p) => [p.name, p.location, p.required, p.type])).toEqual([
      ['id', 'path', true, 'integer'],
      ['verbose', 'query', false, 'boolean'],
    ]);
    expect(request.status).toBe('in_review');
    expect(request.secured).toBe(true);
    expect(find('get /planets').secured).toBe(false);
  });

  it('generates an example and stops at a schema that contains itself', () => {
    const content = find('put /planets/{id}').body?.contents[0];
    expect(content?.generated).toBe(true);
    expect(content?.examples[0]?.value).toMatchObject({ name: 'name', kind: 'rock' });
    expect(content?.fields.map((field) => [field.name, field.type, field.required])).toEqual([
      ['name', 'string', true],
      ['kind', 'string', false],
      ['moons', 'object[]', false],
    ]);
  });

  it('keeps several responses with one status code apart', () => {
    const responses = find('put /planets/{id}').responses;
    expect(responses.map((r) => [r.status, r.name])).toEqual([
      ['200', ''],
      ['400', 'No name'],
      ['400', 'Too big'],
    ]);
    expect(responses[2]?.contents[0]?.examples).toEqual([{ name: 'Too big', value: { max: 5 } }]);
  });

  it('lets the outer schema decide what a dynamic reference means', () => {
    const content = find('get /planets').responses[0]?.contents[0];
    expect(content?.fields[0]?.children.map((field) => field.name)).toContain('name');
  });

  it('lists a request under each of its tags', () => {
    expect(groupByTag(model.requests).map((g) => [g.tag, g.requests.length])).toEqual([
      ['Planets', 1],
      ['Admin', 1],
      ['Other', 1],
    ]);
  });
});

describe('snippets', () => {
  const request = find('put /planets/{id}');
  const content = request.body?.contents[0] ?? null;
  const call = outgoing(request, 'https://api.example.com', content, { name: 'Mars' });

  it('fills in the path and sends the implied headers', () => {
    expect(fetchSnippet(call)).toContain('https://api.example.com/planets/1');
    expect(fetchSnippet(call)).toContain('"Authorization": "Bearer <token>"');
    expect(axiosSnippet(call)).toContain("method: 'put'");
  });

  it('writes TypeScript for parameters and the body', () => {
    const types = requestTypesSnippet(request, content);
    expect(types).toContain('interface PathParams {\n  id: number;\n}');
    expect(types).toContain('kind?: "rock" | "gas";');
  });
});
