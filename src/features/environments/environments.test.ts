import { describe, expect, it } from 'vitest';

import type { Variable } from '@/entities/environment/environmentGateway';

import { parseEnvFile } from '@/features/environments/envFile';
import { mergeEntries } from '@/features/environments/variables';

describe('parseEnvFile', () => {
  it('reads assignments, quotes and exports, and ignores comments and blank lines', () => {
    const text = [
      '# comment',
      '',
      'export API_KEY="a b"',
      "BASE_URL = 'https://x.test?a=1'",
      'EMPTY=',
      'not an assignment',
      'API_KEY=last',
    ].join('\n');

    expect(parseEnvFile(text)).toEqual([
      { key: 'API_KEY', value: 'last' },
      { key: 'BASE_URL', value: 'https://x.test?a=1' },
      { key: 'EMPTY', value: '' },
    ]);
  });
});

describe('mergeEntries', () => {
  const stored: Variable[] = [
    { key: 'TOKEN', value: null, secret: true, enabled: true, description: null },
    { key: 'URL', value: 'https://x.test', secret: false, enabled: false, description: 'Base' },
  ];

  it('adds new keys as secrets and leaves values it was not given alone', () => {
    const { variables, counts } = mergeEntries(stored, [
      { key: 'URL', value: 'https://x.test' },
      { key: 'NEW', value: '1' },
    ]);

    expect(counts).toEqual({ created: 1, updated: 0, unchanged: 1 });
    expect(variables[0]).not.toHaveProperty('value');
    expect(variables[2]).toMatchObject({ key: 'NEW', value: '1', secret: true });
  });

  it('replaces a value without changing the rest of the variable', () => {
    const { variables, counts } = mergeEntries(stored, [{ key: 'URL', value: 'https://y.test' }]);

    expect(counts.updated).toBe(1);
    expect(variables[1]).toEqual({
      key: 'URL',
      value: 'https://y.test',
      secret: false,
      enabled: false,
      description: 'Base',
    });
  });
});
