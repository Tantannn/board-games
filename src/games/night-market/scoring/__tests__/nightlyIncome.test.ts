import { describe, expect, it } from 'vitest';
import { VENDOR_TARGET } from '../../constants';
import { MARKET } from '../../market/marketLayout';
import type { Stall, VendorType } from '../../types';
import { nightlyIncome } from '../scoringLogic';

// Placements use the plot numbers printed on the board (1-85).
type Placement = readonly [plot: number, owner: string, vendor: VendorType];

const market = (placements: readonly Placement[]): Stall[] => {
  const stalls: Stall[] = MARKET.blockOf.map(() => ({ owner: null, vendor: null }));
  for (const [plot, owner, vendor] of placements) stalls[plot - 1] = { owner, vendor };
  return stalls;
};

const income = (placements: readonly Placement[]) => nightlyIncome(market(placements), MARKET.neighbours);

const row = (plots: readonly number[], owner: string, vendor: VendorType): Placement[] =>
  plots.map((p) => [p, owner, vendor] as const);

describe('board layout', () => {
  it('numbers plots zone by zone like the printed board', () => {
    expect(MARKET.blockOf).toHaveLength(85);
    expect(MARKET.blockOf[0]).toBe('A');
    expect(MARKET.blockOf[14]).toBe('A'); // plot 15 closes zone 1
    expect(MARKET.blockOf[15]).toBe('B'); // plot 16 opens zone 2
    expect(MARKET.blockOf[84]).toBe('F');
  });

  it('links plots edge to edge only (printed board adjacency)', () => {
    const n = (plot: number) => MARKET.neighbours[plot - 1]?.map((i) => i + 1).sort((a, b) => a - b);
    expect(n(1)).toEqual([2, 3]);
    expect(n(7)).toEqual([3, 6, 8, 11]);
    expect(n(9)).toEqual([5, 8]); // nothing below, nothing across the walkway
  });
});

describe('nightlyIncome on the real market', () => {
  it('sanity: max chain sizes used below', () => {
    expect(VENDOR_TARGET.boba).toBe(3);
    expect(VENDOR_TARGET.stinkyTofu).toBe(6);
    expect(VENDOR_TARGET.guaBao).toBe(5);
  });

  it('pays nothing for an empty market', () => {
    expect(income([])).toEqual({});
  });

  it('pays the incomplete table for an unfinished chain', () => {
    expect(income(row([1, 2], '0', 'boba'))).toEqual({ '0': 20 });
  });

  it('pays the complete table for a full chain', () => {
    expect(income(row([16, 17, 18], '0', 'boba'))).toEqual({ '0': 50 });
  });

  it('splits an oversize chain into a complete chain plus the rest', () => {
    expect(income(row([16, 17, 18, 19], '0', 'boba'))).toEqual({ '0': 60 });
  });

  it('pays several complete chains from one big group', () => {
    // 13 connected stinky-tofu plots in zone 6: 2 x complete 6 (140) + incomplete 1 (10)
    expect(income(row([71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83], '0', 'stinkyTofu'))).toEqual({ '0': 290 });
  });

  it('scores separate groups of the same type separately', () => {
    expect(income([...row([1, 2], '0', 'boba'), ...row([16, 17], '0', 'boba')])).toEqual({ '0': 40 });
  });

  it('does not join groups across a walkway', () => {
    // 9 (zone 1) and 22 (zone 2) sit on the same row with a walkway between
    expect(income([...row([9], '0', 'boba'), ...row([22], '0', 'boba')])).toEqual({ '0': 20 });
  });

  it('does not join plots of different owners', () => {
    expect(income([[16, '0', 'boba'], [17, '1', 'boba'], [18, '0', 'boba']])).toEqual({ '0': 20, '1': 10 });
  });

  it('does not join different stall types', () => {
    expect(income([[16, '0', 'boba'], [17, '0', 'satay'], [18, '0', 'boba']])).toEqual({ '0': 30 });
  });

  it('ignores owned plots without a stall', () => {
    const stalls = market([[16, '0', 'boba']]);
    stalls[16] = { owner: '0', vendor: null };
    expect(nightlyIncome(stalls, MARKET.neighbours)).toEqual({ '0': 10 });
  });

  it('adds up mixed chains for several players', () => {
    expect(income([
      ...row([16, 17, 18], '0', 'boba'), ...row([28], '0', 'satay'),
      ...row([43, 44, 45, 46, 47], '1', 'guaBao'),
    ])).toEqual({ '0': 60, '1': 110 });
  });
});
