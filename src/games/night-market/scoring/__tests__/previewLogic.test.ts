import { describe, expect, it } from 'vitest';
import { MARKET } from '../../plots/marketLayout';
import type { Stall, TradeOffer } from '../../types';
import { bestPlacement, offerEffect, placeIncomeDelta } from '../previewLogic';
import { standingsOf } from '../standingsLogic';
import { nightsLeft } from '../../status/progressLogic';

const board = (own: readonly (readonly [number, string, Stall['vendor']])[]): Stall[] => {
  const stalls: Stall[] = MARKET.blockOf.map(() => ({ owner: null, vendor: null }));
  for (const [plot, owner, vendor] of own) stalls[plot - 1] = { owner, vendor };
  return stalls;
};
const NB = MARKET.neighbours;
const empty = { stalls: [], vendors: [], coins: 0 };

describe('placement preview', () => {
  it('first stall pays the incomplete payout; matching neighbour pays more', () => {
    const stalls = board([[1, '0', 'boba'], [2, '0', null]]);
    expect(placeIncomeDelta(stalls, NB, 1, '0', 'boba')).toBe(10);
    const best = bestPlacement(stalls, NB, '0', 'boba');
    expect(best?.plot).toBe(1);
    expect(best?.delta).toBe(10);
    expect(best?.joins).toBe(2);
  });
  it('returns null with no free plot', () => {
    expect(bestPlacement(board([[1, '0', 'boba']]), NB, '0', 'boba')).toBeNull();
  });
});

describe('offerEffect', () => {
  it('shows coins and stall income for the receiver', () => {
    const stalls = board([[1, '0', 'boba'], [2, '1', 'boba']]);
    const offer: TradeOffer = { id: 1, from: '1', to: '0', give: { ...empty, stalls: [1] }, get: { ...empty, coins: 10 } };
    const e = offerEffect(stalls, NB, '0', offer);
    expect(e).toMatchObject({ coins: -10, stalls: 1 });
    expect(e.income).toBeGreaterThan(0);
  });
  it('reverses for the sender', () => {
    const offer: TradeOffer = { id: 1, from: '0', to: null, give: { ...empty, coins: 20 }, get: { ...empty, vendors: ['boba'] } };
    expect(offerEffect(board([]), NB, '0', offer)).toMatchObject({ coins: -20, vendors: 1 });
  });
});

describe('standingsOf / nightsLeft', () => {
  it('ranks by income while coins are secret', () => {
    const G = {
      players: { '0': { coins: 50, vendors: [] }, '1': { coins: null, vendors: [] } },
      stalls: board([[1, '1', 'boba']]),
    };
    const rows = standingsOf(G, NB, false);
    expect(rows.map((r) => r.id)).toEqual(['1', '0']);
    expect(rows[1]?.projected).toBe(50);
    expect(rows[0]?.projected).toBeNull();
  });
  it('counts nights left', () => {
    expect(nightsLeft(1)).toBe(5);
    expect(nightsLeft(6)).toBe(0);
    expect(nightsLeft(7)).toBe(0);
  });
});
