import { describe, expect, it } from 'vitest';
import type { NightMarketState } from '../../types';
import { findWinners, rankPlayers } from '../rankLogic';

const standing = (coins: Record<string, number>, owners: string[]): Pick<NightMarketState, 'players' | 'stalls'> => ({
  players: Object.fromEntries(Object.entries(coins).map(([id, c]) => [id, { coins: c, vendors: [] }])),
  stalls: owners.map((o) => ({ owner: o, vendor: null })),
});

describe('rankPlayers / findWinners', () => {
  it('ranks by coins', () => {
    const G = standing({ '0': 100, '1': 300, '2': 200 }, []);
    expect(rankPlayers(G, ['0', '1', '2'])).toEqual(['1', '2', '0']);
    expect(findWinners(G, ['0', '1', '2'])).toEqual(['1']);
  });

  it('breaks coin ties by stalls owned', () => {
    const G = standing({ '0': 500, '1': 500 }, ['1', '1', '0']);
    expect(findWinners(G, ['0', '1'])).toEqual(['1']);
  });

  it('shares the win on a full tie', () => {
    const G = standing({ '0': 500, '1': 500 }, ['0', '1']);
    expect(findWinners(G, ['0', '1'])).toEqual(['0', '1']);
  });
});
