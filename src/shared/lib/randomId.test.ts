import { afterEach, describe, expect, it, vi } from 'vitest';

import { randomId } from '@/shared/lib/randomId';

describe('randomId', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('works where only getRandomValues exists, as over plain HTTP', () => {
    const real = crypto;
    vi.stubGlobal('crypto', {
      getRandomValues: (bytes: Uint8Array<ArrayBuffer>) => real.getRandomValues(bytes),
    });

    expect(randomId()).toMatch(/^[0-9a-f]{32}$/);
    expect(randomId()).not.toBe(randomId());
  });
});
