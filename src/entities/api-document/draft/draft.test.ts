import { describe, expect, it } from 'vitest';

import type { RequestDraft } from '@/entities/api-document/draft/types';
import type { JsonObject } from '@/shared/types/json';

import { draftFromCurl } from '@/entities/api-document/draft/fromCurl';
import { findProblem } from '@/entities/api-document/draft/problems';
import { emptyResponse, rawOperationOf, readDraft } from '@/entities/api-document/draft/readDraft';
import { inferShape, newField } from '@/entities/api-document/draft/shape';
import { writeOperation } from '@/entities/api-document/draft/writeOperation';
import { readDocument } from '@/entities/api-document/model/readDocument';

const document: JsonObject = {
  openapi: '3.1.0',
  info: { title: 'Galaxy', version: '1' },
  paths: {
    '/planets/{id}': {
      parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
      put: {
        operationId: 'replacePlanet',
        summary: 'Replace',
        'x-owner': 'core',
        callbacks: { done: {} },
        parameters: [{ $ref: '#/components/parameters/Verbose' }],
        requestBody: {
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/Planet' } },
            'application/xml': { schema: { type: 'string' } },
          },
        },
        responses: {
          '200': {
            description: 'Saved',
            headers: { 'X-Rate': { schema: { type: 'integer' } } },
            content: { 'application/json': { schema: { $ref: '#/components/schemas/Planet' } } },
          },
          '404': { $ref: '#/components/responses/Missing' },
        },
      },
    },
  },
  components: {
    parameters: { Verbose: { name: 'verbose', in: 'query', schema: { type: 'boolean' } } },
    responses: { Missing: { description: 'Not found' } },
    schemas: {
      Name: { type: 'string', minLength: 2 },
      Planet: {
        type: 'object',
        required: ['name'],
        properties: { name: { $ref: '#/components/schemas/Name' }, mass: { type: 'number' } },
      },
    },
  },
};

function open() {
  const request = readDocument(document).requests[0];
  if (request === undefined) throw new Error('no request');
  const draft = readDraft(document, request);
  return { draft, original: { draft, method: request.method, path: request.path } };
}

const save = (change: (draft: RequestDraft) => void) => {
  const { draft, original } = open();
  const edited = structuredClone(draft);
  change(edited);
  return writeOperation({ document, draft: edited, original });
};

const previous = rawOperationOf(document, 'put', '/planets/{id}');

describe('writeOperation', () => {
  it('writes an untouched request back exactly as it was', () => {
    expect(save(() => undefined)).toEqual(previous);
  });

  it('changes only what was edited', () => {
    const result = save((draft) => {
      draft.summary = 'Replace a planet';
      draft.status = 'in_review';
    });
    expect(result).toEqual({
      ...previous,
      summary: 'Replace a planet',
      'x-schematica-status': 'in_review',
    });
  });

  it('keeps references, other media types and headers while editing around them', () => {
    const result = save((draft) => {
      if (draft.body === null) throw new Error('no body');
      draft.body.examples = [{ id: 'x', name: 'Example', text: '{"name":"Mars"}' }];
      const ok = draft.responses[0];
      if (ok) ok.description = 'Stored';
    });
    expect(result['requestBody']).toEqual({
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/Planet' },
          example: { name: 'Mars' },
        },
        'application/xml': { schema: { type: 'string' } },
      },
    });
    expect(result['responses']).toMatchObject({
      '200': { description: 'Stored', headers: { 'X-Rate': {} } },
      '404': { $ref: '#/components/responses/Missing' },
    });
    expect(result['parameters']).toEqual(previous['parameters']);
  });

  it('keeps the reference of a field nobody touched when the shape changes', () => {
    const result = save((draft) => {
      if (draft.body === null) throw new Error('no body');
      draft.body.shape.push(newField({ name: 'moons', kind: 'integer' }));
      // A body edited by hand stops being the component and gets its own schema.
      draft.body.component = null;
    });
    expect(result).toMatchObject({
      requestBody: {
        content: {
          'application/json': {
            schema: {
              required: ['name'],
              properties: {
                name: { $ref: '#/components/schemas/Name' },
                moons: { type: 'integer' },
              },
            },
          },
        },
      },
    });
  });

  it('writes a reference when a component is chosen for a body, alone or as a list', () => {
    for (const list of [false, true]) {
      const result = save((draft) => {
        if (draft.body === null) throw new Error('no body');
        Object.assign(draft.body, { component: 'Name', list, shape: [] });
      });
      const ref = { $ref: '#/components/schemas/Name' };
      expect(result).toMatchObject({
        requestBody: {
          content: {
            'application/json': { schema: list ? { type: 'array', items: ref } : ref },
          },
        },
      });
    }
  });

  it('stores several responses with one status as named variants that read back', () => {
    const result = save((draft) => {
      for (const name of ['No name', 'Too big']) {
        const response = emptyResponse('400');
        response.name = name;
        if (response.body) {
          response.body.examples = [{ id: name, name: 'Example', text: `{"title":"${name}"}` }];
          response.body.shape = inferShape({ title: name }, []);
        }
        draft.responses.push(response);
      }
    });
    const next = structuredClone(document);
    const paths = next['paths'] as Record<string, Record<string, unknown>>;
    (paths['/planets/{id}'] as Record<string, unknown>)['put'] = result;
    const responses = readDocument(next).requests[0]?.responses ?? [];
    expect(responses.filter((r) => r.status === '400').map((r) => r.name)).toEqual([
      'No name',
      'Too big',
    ]);
    expect(responses.at(-1)?.status).toBe('404');
    expect(responses.find((r) => r.name === 'Too big')?.contents[0]?.examples[0]?.value).toEqual({
      title: 'Too big',
    });
  });
});

describe('inferShape', () => {
  it('follows the example but leaves decided fields alone', () => {
    const decided = [newField({ name: 'id', kind: 'string', description: 'chosen' })];
    const shape = inferShape({ id: 5, tags: ['a'], at: '2026-03-15' }, decided);
    expect(shape.map((f) => [f.name, f.kind, f.list, f.format])).toEqual([
      ['id', 'string', false, ''],
      ['tags', 'string', true, ''],
      ['at', 'string', false, 'date'],
    ]);
    expect(inferShape({ id: 5 }, shape).map((f) => f.name)).toEqual(['id']);
  });
});

describe('drafts from cURL', () => {
  it('guesses parameters and shape, and asks for a type it cannot guess', () => {
    const draft = draftFromCurl(
      'curl -X QUERY \'https://a.example/کاربران/{شناسه}?page=2\' -d \'{"نام":"x"}\'',
    );
    expect(draft.method).toBe('query');
    expect(draft.parameters.map((p) => [p.name, p.location, p.type])).toEqual([
      ['شناسه', 'path', ''],
      ['page', 'query', 'integer'],
    ]);
    expect(draft.body?.shape.map((f) => f.name)).toEqual(['نام']);
    expect(findProblem(draft, new Set())?.message).toBe('Choose a type for {شناسه}.');
  });
});
