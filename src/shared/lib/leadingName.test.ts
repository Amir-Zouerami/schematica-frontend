import { describe, expect, it } from 'vitest';

import { leadingName } from '@/shared/lib/leadingName';

describe('a sentence that begins with a person', () => {
  it('separates the name, so it cannot turn the sentence around', () => {
    expect(leadingName('سارا کاظمی mentioned you', 'سارا کاظمی')).toEqual({
      name: 'سارا کاظمی',
      rest: ' mentioned you',
    });
  });

  it('leaves other sentences whole', () => {
    expect(leadingName('Updated GET /pay.', 'سارا')).toEqual({
      name: null,
      rest: 'Updated GET /pay.',
    });
    expect(leadingName('Anything', '')).toEqual({ name: null, rest: 'Anything' });
  });
});
