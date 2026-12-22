import { describe, expect, it } from 'vitest';
import { parseLayout } from '../../market/marketLayout';
import type { Stall } from '../../types';
import { findGroups, groupIncome } from '../scoringLogic';

const empty = (n: number): Stall[] => Array.from({ length: n }, () => ({ owner: null, vendor: null }));

describe('groupIncome', () => {
  it('pays the incomplete table below max', () => expect(groupIncome(2, 3)).toBe(20));
  it('pays the complete table at max', () => expect(groupIncome(3, 3)).toBe(50));
  it('splits overflow into complete + rest', () => expect(groupIncome(4, 3)).toBe(60));
  it('pays 0 for the odd cases the table lacks', () => expect(groupIncome(0, 3)).toBe(0));
});

describe('findGroups', () => {
  it('joins same-owner same-vendor neighbours only', () => {
    // stalls: A0 A1 A2 (row 0), A3 (row 1 under A1)
    const { neighbours } = parseLayout(['AAA', '.A.']);
    const g = empty(4);
    g[0] = { owner: '0', vendor: 'boba' };
    g[1] = { owner: '0', vendor: 'boba' };
    g[3] = { owner: '0', vendor: 'boba' };
    g[2] = { owner: '1', vendor: 'boba' };
    const sizes = findGroups(g, neighbours).map((x) => `${x.owner}:${x.vendor}:${x.size}`).sort();
    expect(sizes).toEqual(['0:boba:3', '1:boba:1']);
  });

  it('does not join across an alley or into another block', () => {
    const { neighbours } = parseLayout(['A.A', 'AB.']);
    const g = empty(4).map(() => ({ owner: '0', vendor: 'boba' as const }));
    expect(findGroups(g, neighbours).map((x) => x.size).sort()).toEqual([1, 1, 2]);
  });
});

describe('groupSizeAt / chainsOf', () => {
  it('measures the group a plot belongs to and lists split chains', async () => {
    const { groupSizeAt, chainsOf } = await import('../scoringLogic');
    const { neighbours } = parseLayout(['AAAA']);
    const g = empty(4).map(() => ({ owner: '0', vendor: 'boba' as const }));
    expect(groupSizeAt(g, neighbours, 2)).toBe(4);
    expect(groupSizeAt(empty(4), neighbours, 0)).toBe(0);
    // boba max 3: 4 in a row = complete 3 (50) + incomplete 1 (10)
    expect(chainsOf(g, neighbours, '0').map((c) => [c.size, c.complete, c.pay])).toEqual([[3, true, 50], [1, false, 10]]);
  });
});
