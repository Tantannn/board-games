import { describe, expect, it } from 'vitest';
import type { NightMarketState } from '../../types';
import { findWinners, rankPlayers } from '../rankLogic';

type Own = readonly [owner: string, built: boolean];

const standing = (coins: Record<string, number>, owned: readonly Own[]): Pick<NightMarketState, 'players' | 'stalls'> => ({
  players: Object.fromEntries(Object.entries(coins).map(([id, c]) => [id, { coins: c, vendors: [] }])),
  stalls: owned.map(([owner, built]) => ({ owner, vendor: built ? ('boba' as const) : null })),
});

describe('rankPlayers / findWinners', () => {
  it('ranks by coins', () => {
    const G = standing({ '0': 100, '1': 300, '2': 200 }, []);
    expect(rankPlayers(G, ['0', '1', '2'])).toEqual(['1', '2', '0']);
    expect(findWinners(G, ['0', '1', '2'])).toEqual(['1']);
  });

  it('breaks coin ties by built stalls first', () => {
    const G = standing({ '0': 50, '1': 50 }, [['0', true], ['1', false], ['1', false], ['1', false]]);
    expect(findWinners(G, ['0', '1'])).toEqual(['0']);
  });

  it('then by plots owned', () => {
    const G = standing({ '0': 50, '1': 50 }, [['0', false], ['1', false], ['1', false]]);
    expect(findWinners(G, ['0', '1'])).toEqual(['1']);
  });

  it('shares the win on a full tie', () => {
    const G = standing({ '0': 50, '1': 50 }, [['0', false], ['1', false]]);
    expect(findWinners(G, ['0', '1'])).toEqual(['0', '1']);
  });
});
