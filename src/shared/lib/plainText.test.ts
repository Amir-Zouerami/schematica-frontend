import { describe, expect, it } from 'vitest';

import { plainText } from '@/shared/lib/plainText';

describe('a Markdown note shown as a preview', () => {
  it('drops the marks and keeps the words', () => {
    expect(
      plainText('## Title\n**bold** _soft_ `price` and [the docs](https://x.example) > ok'),
    ).toBe('Title bold soft price and the docs > ok');
  });

  it('leaves names with underscores and Persian text alone', () => {
    expect(plainText('use created_at_time لطفاً `قیمت` را ببین')).toBe(
      'use created_at_time لطفاً قیمت را ببین',
    );
  });
});
