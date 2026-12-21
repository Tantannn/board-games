import { describe, expect, it } from 'vitest';
import { GRID_COLS, GRID_ROWS } from '../../constants';
import { findGroups, groupIncome } from '../scoringLogic';
import type { Stall } from '../../types';

const emptyGrid = (): Stall[] =>
  Array.from({ length: GRID_COLS * GRID_ROWS }, () => ({ owner: null, vendor: null }));

describe('groupIncome', () => {
  it('pays partial rate below target', () => expect(groupIncome(2, 3)).toBe(800));
  it('pays complete rate for a full set', () => expect(groupIncome(3, 3)).toBe(4500));
  it('splits overflow into set + partial', () => expect(groupIncome(4, 3)).toBe(4900));
});

describe('findGroups', () => {
  it('joins orthogonal same-owner same-vendor stalls only', () => {
    const g = emptyGrid();
    g[0] = { owner: '0', vendor: 'tea' };
    g[1] = { owner: '0', vendor: 'tea' };
    g[GRID_COLS + 1] = { owner: '0', vendor: 'tea' };
    g[2] = { owner: '1', vendor: 'tea' };
    g[GRID_COLS + 2] = { owner: '0', vendor: 'noodles' };
    const sizes = findGroups(g).map((x) => `${x.owner}:${x.vendor}:${x.size}`).sort();
    expect(sizes).toEqual(['0:noodles:1', '0:tea:3', '1:tea:1']);
  });

  it('does not wrap across row edges', () => {
    const g = emptyGrid();
    g[GRID_COLS - 1] = { owner: '0', vendor: 'tea' };
    g[GRID_COLS] = { owner: '0', vendor: 'tea' };
    expect(findGroups(g)).toHaveLength(2);
  });
});
