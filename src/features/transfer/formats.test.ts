import { describe, expect, it } from 'vitest';

import { guessFormat } from '@/features/transfer/formats';

const archive = JSON.stringify({ version: '1.0', collections: [], requests: [], folders: [] });

describe('guessing the format of a file', () => {
  it('knows a TAPA archive by its extension, or by what is in a .json file', () => {
    expect(guessFormat('workspace.tapa', archive)).toBe('tapa-archive');
    expect(guessFormat('backup.json', archive)).toBe('tapa-archive');
  });

  it('does not take other JSON for an archive', () => {
    const postman = JSON.stringify({ info: { _postman_id: 'x' }, item: [] });
    const openapi = JSON.stringify({ openapi: '3.1.0', paths: {} });
    expect(guessFormat('c.json', postman)).toBe('postman-collection');
    expect(guessFormat('api.json', openapi)).toBe('openapi-json');
    expect(guessFormat('notes.json', '{ not json')).toBe('openapi-json');
  });

  it('keeps knowing YAML, and leaves anything else to the person', () => {
    expect(guessFormat('api.yaml', 'openapi: 3.1.0')).toBe('openapi-yaml');
    expect(guessFormat('request.sh', 'curl x')).toBeNull();
  });
});
