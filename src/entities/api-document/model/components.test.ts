import { describe, expect, it } from 'vitest';

import { componentSchemas, renameSchema } from '@/entities/api-document/model/components';

const document = {
  openapi: '3.1.0',
  components: {
    schemas: {
      User: { type: 'object', description: 'A person' },
      UserList: { type: 'array', items: { $ref: '#/components/schemas/User' } },
      Id: { $ref: '#/components/schemas/User/properties/id' },
      Other: { $ref: '#/components/schemas/UserList' },
    },
  },
};

describe('componentSchemas', () => {
  it('lists each schema with its description', () => {
    expect(componentSchemas(document)[0]).toMatchObject({ name: 'User', description: 'A person' });
  });
});

describe('renameSchema', () => {
  it('moves the schema and every reference to it, leaving similar names alone', () => {
    const renamed = renameSchema(document, 'User', 'Person', { type: 'object' });

    expect(componentSchemas(renamed).map((schema) => schema.name)).toEqual([
      'Person',
      'UserList',
      'Id',
      'Other',
    ]);
    expect(renamed).toMatchObject({
      components: {
        schemas: {
          UserList: { items: { $ref: '#/components/schemas/Person' } },
          Id: { $ref: '#/components/schemas/Person/properties/id' },
          Other: { $ref: '#/components/schemas/UserList' },
        },
      },
    });
  });

  it('refuses to take over an existing name', () => {
    expect(() => renameSchema(document, 'User', 'Other', {})).toThrow('already exists');
  });
});
