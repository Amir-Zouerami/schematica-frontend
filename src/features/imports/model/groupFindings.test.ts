import { describe, expect, it } from 'vitest';

import type { Finding } from '@/features/imports/api/importSchemas';

import { groupFindings, summarizeByCode } from '@/features/imports/model/groupFindings';

function finding(overrides: Partial<Finding>): Finding {
  return {
    severity: 'info',
    category: 'style',
    code: 'operation-tags',
    message: 'm',
    path: '$',
    ...overrides,
  };
}

describe('groupFindings', () => {
  it('separates what blocks, what breaks the spec, and what is only advice', () => {
    const groups = groupFindings([
      finding({ category: 'structure', code: 'a' }),
      finding({ category: 'spec', code: 'b' }),
      finding({ category: 'style', code: 'c' }),
      finding({ category: 'style', code: 'd' }),
    ]);

    expect(groups.structure.map((entry) => entry.code)).toEqual(['a']);
    expect(groups.spec.map((entry) => entry.code)).toEqual(['b']);
    expect(groups.style.map((entry) => entry.code)).toEqual(['c', 'd']);
  });

  it('returns empty groups when there are no findings', () => {
    expect(groupFindings([])).toEqual({ structure: [], spec: [], style: [] });
  });
});

describe('summarizeByCode', () => {
  it('collapses repeats into one line per rule, most frequent first', () => {
    const summary = summarizeByCode([
      finding({ code: 'rare' }),
      finding({ code: 'common' }),
      finding({ code: 'common' }),
      finding({ code: 'common' }),
    ]);

    expect(summary.map((entry) => [entry.code, entry.count])).toEqual([
      ['common', 3],
      ['rare', 1],
    ]);
  });

  it('orders rules with the same count alphabetically so the list is stable', () => {
    const summary = summarizeByCode([finding({ code: 'b' }), finding({ code: 'a' })]);

    expect(summary.map((entry) => entry.code)).toEqual(['a', 'b']);
  });
});
