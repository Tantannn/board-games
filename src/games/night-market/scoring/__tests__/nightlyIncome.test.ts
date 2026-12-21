import { describe, expect, it } from 'vitest';
import { COMPLETE_RATE, PARTIAL_RATE, VENDOR_TARGET } from '../../constants';
import { MARKET } from '../../market/marketLayout';
import type { Stall, VendorType } from '../../types';
import { nightlyIncome } from '../scoringLogic';

// Stall index at a MARKET_MAP (row, col); throws on alleys so a map edit fails loudly.
const stallAt = (row: number, col: number): number => {
  const i = MARKET.cells[row * MARKET.cols + col];
  if (i === null || i === undefined) throw new Error(`no stall at ${row},${col}`);
  return i;
};

type Placement = readonly [row: number, col: number, owner: string, vendor: VendorType];

const market = (placements: readonly Placement[]): Stall[] => {
  const stalls: Stall[] = MARKET.blockOf.map(() => ({ owner: null, vendor: null }));
  for (const [r, c, owner, vendor] of placements) stalls[stallAt(r, c)] = { owner, vendor };
  return stalls;
};

const income = (placements: readonly Placement[]) => nightlyIncome(market(placements), MARKET.neighbours);

describe('nightlyIncome on the real market', () => {
  it('sanity: set sizes used below', () => {
    expect(VENDOR_TARGET.tea).toBe(3);
    expect(VENDOR_TARGET.jewelry).toBe(6);
  });

  it('pays nothing for an empty market', () => {
    expect(income([])).toEqual({});
  });

  it('pays partial rate for an unfinished group', () => {
    // tea x2 in block A, set of 3 → 2 x 400
    expect(income([[0, 0, '0', 'tea'], [0, 1, '0', 'tea']])).toEqual({ '0': 2 * PARTIAL_RATE });
  });

  it('pays complete rate for an exact set', () => {
    // tea x3 in a row → 3 x 1500 = 4500
    expect(income([[0, 0, '0', 'tea'], [0, 1, '0', 'tea'], [0, 2, '0', 'tea']])).toEqual({ '0': 4500 });
  });

  it('pays a set plus leftovers when the group is bigger than the set', () => {
    // tea x4 (L-shape) → one set of 3 (4500) + 1 leftover (400) = 4900
    expect(income([[0, 0, '0', 'tea'], [0, 1, '0', 'tea'], [0, 2, '0', 'tea'], [1, 0, '0', 'tea']]))
      .toEqual({ '0': 4900 });
  });

  it('pays several full sets from one big group', () => {
    // jewelry (set 6) on 13 connected stalls of block B: rows 0-1 cols 6-9, row 2 cols 6-10
    const cells: Placement[] = [];
    for (const c of [6, 7, 8, 9]) cells.push([0, c, '0', 'jewelry'], [1, c, '0', 'jewelry']);
    for (const c of [6, 7, 8, 9, 10]) cells.push([2, c, '0', 'jewelry']);
    // 2 sets x 6 x 1500 + 1 leftover x 400 = 18400
    expect(income(cells)).toEqual({ '0': 2 * 6 * COMPLETE_RATE + PARTIAL_RATE });
    expect(income(cells)['0']).toBe(18400);
  });

  it('scores separate groups of the same food separately', () => {
    // tea x2 in block A + tea x2 in block C: two unfinished groups, never one set of 4
    expect(income([
      [0, 0, '0', 'tea'], [0, 1, '0', 'tea'],
      [0, 14, '0', 'tea'], [0, 15, '0', 'tea'],
    ])).toEqual({ '0': 4 * PARTIAL_RATE });
  });

  it('does not join groups across an alley', () => {
    // A (2,4) and B (2,6) are on the same row with alley column 5 between: 2 singles
    expect(income([[2, 4, '0', 'tea'], [2, 6, '0', 'tea']])).toEqual({ '0': 2 * PARTIAL_RATE });
  });

  it('does not join stalls of different owners', () => {
    // A row 0: P0 tea | P1 tea | P0 tea → nobody has a group bigger than 1
    expect(income([[0, 0, '0', 'tea'], [0, 1, '1', 'tea'], [0, 2, '0', 'tea']]))
      .toEqual({ '0': 2 * PARTIAL_RATE, '1': PARTIAL_RATE });
  });

  it('does not join different foods', () => {
    expect(income([[0, 0, '0', 'tea'], [0, 1, '0', 'noodles'], [0, 2, '0', 'tea']]))
      .toEqual({ '0': 3 * PARTIAL_RATE });
  });

  it('ignores owned stalls without a vendor', () => {
    const stalls = market([[0, 0, '0', 'tea']]);
    stalls[stallAt(0, 1)] = { owner: '0', vendor: null };
    expect(nightlyIncome(stalls, MARKET.neighbours)).toEqual({ '0': PARTIAL_RATE });
  });

  it('adds up mixed groups for several players', () => {
    expect(income([
      // P0: tea set (4500) + noodles x1 in block D (400)
      [0, 0, '0', 'tea'], [0, 1, '0', 'tea'], [0, 2, '0', 'tea'], [6, 0, '0', 'noodles'],
      // P1: fruit x5 = full set of 5 in block C (5 x 1500 = 7500)
      [0, 14, '1', 'fruit'], [0, 15, '1', 'fruit'], [0, 16, '1', 'fruit'], [1, 14, '1', 'fruit'], [1, 15, '1', 'fruit'],
    ])).toEqual({ '0': 4900, '1': 7500 });
  });
});
