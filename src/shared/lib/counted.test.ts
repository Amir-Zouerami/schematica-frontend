import { describe, expect, it } from 'vitest';

import { counted } from '@/shared/lib/counted';

describe('counted', () => {
  it('uses the singular for exactly one', () => {
    expect([0, 1, 2].map((n) => counted(n, 'request'))).toEqual([
      '0 requests',
      '1 request',
      '2 requests',
    ]);
  });
});
