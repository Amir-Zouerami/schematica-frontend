import { describe, expect, it } from 'vitest';

import {
  isExpandable,
  parseComponentRef,
  parseContent,
  parseSchema,
  typeLabel,
} from '@/features/docs/model/schema';

describe('docs schema model', () => {
  it('labels references, arrays, formats and alternatives', () => {
    expect(typeLabel(parseSchema({ $ref: '#/components/schemas/User' }))).toBe('User');
    expect(
      typeLabel(parseSchema({ type: 'array', items: { $ref: '#/components/schemas/User' } })),
    ).toBe('User[]');
    expect(typeLabel(parseSchema({ type: 'string', format: 'uuid' }))).toBe('string (uuid)');
    expect(typeLabel(parseSchema({ oneOf: [{ type: 'string' }, { type: 'integer' }] }))).toBe(
      'string | integer',
    );
    expect(typeLabel(parseSchema({ type: ['string', 'null'] }))).toBe('string | null');
    expect(typeLabel(parseSchema({ properties: { id: {} } }))).toBe('object');
  });

  it('keeps the rest of a schema when one keyword is malformed', () => {
    const schema = parseSchema({ type: 'string', required: 'yes', maxLength: 5 });

    expect(schema.maxLength).toBe(5);
    expect(schema.required).toBeUndefined();
  });

  it('reads component references, including escaped names', () => {
    expect(parseComponentRef('#/components/requestBodies/a~1b~0c')).toEqual({
      kind: 'requestBodies',
      name: 'a/b~c',
    });
    expect(parseComponentRef('./other.yaml#/User')).toBeNull();
  });

  it('knows which schemas have something to expand', () => {
    expect(isExpandable(parseSchema({ $ref: '#/components/schemas/User' }))).toBe(true);
    expect(isExpandable(parseSchema({ type: 'array', items: { type: 'string' } }))).toBe(false);
    expect(isExpandable(parseSchema({ type: 'object', properties: { id: {} } }))).toBe(true);
    expect(isExpandable(parseSchema({ type: 'string' }))).toBe(false);
  });

  it('collects the schema and examples of each media type', () => {
    expect(
      parseContent({
        content: {
          'application/json': {
            schema: { type: 'string' },
            example: 'سلام',
            examples: { named: { value: { a: 1 } } },
          },
        },
      }),
    ).toEqual([
      {
        mediaType: 'application/json',
        schema: { type: 'string' },
        examples: [
          { name: 'example', value: 'سلام' },
          { name: 'named', value: { a: 1 } },
        ],
      },
    ]);
  });
});
