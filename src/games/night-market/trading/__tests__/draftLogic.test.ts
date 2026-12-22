import { describe, expect, it } from 'vitest';
import { clampCoins, emptyBundle, removeVendor } from '../draftLogic';

describe('clampCoins', () => {
  it.each([
    [250, 1000, 250],
    [-5, 1000, 0],
    [5000, 1000, 1000],
    [Number.NaN, 1000, 0],
    [12.6, 1000, 10],
    [16, 1000, 20],
    [10, -1, 0],
  ])('clampCoins(%d, %d) = %d', (n, max, out) => expect(clampCoins(n, max)).toBe(out));
});

describe('removeVendor', () => {
  it('removes one copy of the type', () => {
    const b = { ...emptyBundle(), vendors: ['boba', 'dumplings', 'boba'] as const };
    expect(removeVendor({ ...b, vendors: [...b.vendors] }, 'boba').vendors).toEqual(['dumplings', 'boba']);
  });
});
