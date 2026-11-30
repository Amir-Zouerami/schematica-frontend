import { describe, expect, it } from 'vitest';

import { layoutUniverse, universeColumns } from '@/pages/universe/orbLayout';

const apart = (count: number, columns: number) => {
  const { orbs } = layoutUniverse(count, columns);
  return orbs.every((a, i) =>
    orbs.slice(i + 1).every((b) => Math.hypot(a.x - b.x, a.y - b.y) >= (a.size + b.size) / 2),
  );
};

describe('the projects canvas', () => {
  it('never lets two circles overlap', () => {
    for (const columns of [1, 3, 5]) expect(apart(30, columns)).toBe(true);
  });

  it('keeps every circle inside the area that can be fitted to the screen', () => {
    const { orbs, width, height } = layoutUniverse(11, 4);
    for (const orb of orbs) {
      expect(orb.x - orb.size / 2).toBeGreaterThanOrEqual(0);
      expect(orb.x + orb.size / 2).toBeLessThanOrEqual(width);
      expect(orb.y - orb.size / 2).toBeGreaterThanOrEqual(0);
      expect(orb.y + orb.size / 2).toBeLessThanOrEqual(height);
    }
  });

  it('centres a row that is not full', () => {
    const { orbs, width } = layoutUniverse(4, 3);
    expect(orbs[3]?.x).toBe(width / 2);
  });

  // A phone shows one circle under another: no wide cells, no drifting apart.
  it('stacks one column closely', () => {
    const { orbs, width } = layoutUniverse(3, 1);
    expect(width).toBeLessThanOrEqual(360);
    for (let i = 1; i < orbs.length; i++) {
      const [above, below] = [orbs[i - 1], orbs[i]];
      const gap = (below?.y ?? 0) - (above?.y ?? 0) - ((above?.size ?? 0) + (below?.size ?? 0)) / 2;
      expect(gap).toBeGreaterThanOrEqual(30);
      expect(gap).toBeLessThanOrEqual(50);
    }
  });

  it('uses one column on a phone and spreads out on a wide screen', () => {
    expect(universeColumns(30, 390)).toBe(1);
    expect(universeColumns(3, 1440)).toBe(3);
    expect(universeColumns(20, 1440)).toBe(6);
  });
});
