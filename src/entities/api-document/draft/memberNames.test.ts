import { describe, expect, it } from 'vitest';

import { draftFromCurl } from '@/entities/api-document/draft/fromCurl';
import { rawOperationOf, readDraft } from '@/entities/api-document/draft/readDraft';
import { inferShape } from '@/entities/api-document/draft/shape';
import { writeOperation } from '@/entities/api-document/draft/writeOperation';
import { readDocument } from '@/entities/api-document/model/readDocument';
import { resolveSchema } from '@/entities/api-document/model/refs';

/** Names that mean something to JavaScript but are ordinary field names in an API. */
const awkward = ['constructor', 'toString', 'valueOf', 'hasOwnProperty'];

describe('fields named like built-in members', () => {
  it('drops them from the shape when the example no longer has them', () => {
    const before = inferShape(Object.fromEntries(awkward.map((name) => [name, 'x'])), []);

    expect(inferShape({ id: 1 }, before).map((field) => field.name)).toEqual(['id']);
  });

  it('survive from a pasted command into the document and back', () => {
    const body = Object.fromEntries(awkward.map((name, index) => [name, index]));
    const draft = draftFromCurl(
      `curl -X POST https://api.example.com/things -d '${JSON.stringify(body)}'`,
    );
    const operation = writeOperation({ document: {}, draft, original: null });
    const document = { paths: { '/things': { post: operation } } };
    const [request] = readDocument(document).requests;
    if (request === undefined) throw new Error('Expected the request to be read back.');
    const again = readDraft(document, request);

    expect(again.body?.shape.map((field) => field.name)).toEqual(awkward);
    expect(JSON.parse(again.body?.examples[0]?.text ?? '{}')).toEqual(body);
    expect(rawOperationOf(document, 'post', '/things')).toEqual(operation);
  });
});

describe('references written by hand', () => {
  it('follows one whose name has a percent sign that is not an escape', () => {
    const document = { components: { schemas: { '100%': { type: 'string' } } } };

    expect(resolveSchema(document, { $ref: '#/components/schemas/100%' })['type']).toBe('string');
  });
});
