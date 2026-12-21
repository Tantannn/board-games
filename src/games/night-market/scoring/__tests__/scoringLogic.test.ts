import { describe, expect, it } from 'vitest';
import { parseLayout } from '../../market/marketLayout';
import type { Stall } from '../../types';
import { findGroups, groupIncome } from '../scoringLogic';

const empty = (n: number): Stall[] => Array.from({ length: n }, () => ({ owner: null, vendor: null }));

describe('groupIncome', () => {
  it('pays partial rate below target', () => expect(groupIncome(2, 3)).toBe(800));
  it('pays complete rate for a full set', () => expect(groupIncome(3, 3)).toBe(4500));
  it('splits overflow into set + partial', () => expect(groupIncome(4, 3)).toBe(4900));
});

describe('findGroups', () => {
  it('joins same-owner same-vendor neighbours only', () => {
    // stalls: A0 A1 A2 (row 0), A3 (row 1 under A1)
    const { neighbours } = parseLayout(['AAA', '.A.']);
    const g = empty(4);
    g[0] = { owner: '0', vendor: 'tea' };
    g[1] = { owner: '0', vendor: 'tea' };
    g[3] = { owner: '0', vendor: 'tea' };
    g[2] = { owner: '1', vendor: 'tea' };
    const sizes = findGroups(g, neighbours).map((x) => `${x.owner}:${x.vendor}:${x.size}`).sort();
    expect(sizes).toEqual(['0:tea:3', '1:tea:1']);
  });

  it('does not join across an alley or into another block', () => {
    const { neighbours } = parseLayout(['A.A', 'AB.']);
    const g = empty(4).map(() => ({ owner: '0', vendor: 'tea' as const }));
    expect(findGroups(g, neighbours).map((x) => x.size).sort()).toEqual([1, 1, 2]);
  });
});
