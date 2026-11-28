import { describe, expect, it } from 'vitest';

import { rtlRuns } from '@/shared/ui/code-field/rtlRuns';

const runs = (line: string) => rtlRuns(line).map(({ from, to }) => line.slice(from, to));

describe('right-to-left runs in a line of code', () => {
  it('keeps a key and its value apart, so neither pulls the punctuation between them', () => {
    expect(runs('  "نام": "سماور برقی",')).toEqual(['نام', 'سماور برقی']);
  });

  it('takes each segment of a Persian address on its own', () => {
    expect(runs("curl 'https://x.ir/فروشگاه‌ها/12/محصولات?دسته=لوازم خانگی'")).toEqual([
      'فروشگاه‌ها',
      'محصولات',
      'دسته',
      'لوازم خانگی',
    ]);
  });

  it('leaves out the spaces and Latin text around a run', () => {
    expect(runs('قیمت (rial) ۲۰۰ ')).toEqual(['قیمت', '۲۰۰']);
    expect(runs('{"a": 1}')).toEqual([]);
  });
});
