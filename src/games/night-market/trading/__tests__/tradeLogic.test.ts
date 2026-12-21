import { describe, expect, it } from 'vitest';
import type { NightMarketState } from '../../types';
import { holds, transfer } from '../tradeLogic';

const makeState = (): NightMarketState => ({
  night: 1,
  stage: 'trade',
  stalls: [
    { owner: '0', vendor: null },
    { owner: '0', vendor: 'tea' },
    { owner: '1', vendor: null },
  ],
  players: {
    '0': { coins: 1000, vendors: ['tea', 'tea', 'toys'] },
    '1': { coins: 500, vendors: ['fruit'] },
  },
  vendorBag: [],
  offers: [],
  nextOfferId: 1,
  ready: [],
  log: [],
  lastDraw: {},
  placedTonight: [],
  timer: { mode: 'off', seconds: { trade: 180, place: 60 } },
  phaseEndsAt: null,
  left: [],
});

describe('holds', () => {
  it('accepts owned empty stalls, held vendors and affordable coins', () => {
    expect(holds(makeState(), '0', { stalls: [0], vendors: ['tea', 'tea'], coins: 1000 })).toBe(true);
  });

  it.each([
    ['stall with a vendor on it', { stalls: [1], vendors: [], coins: 0 }],
    ['stall owned by someone else', { stalls: [2], vendors: [], coins: 0 }],
    ['duplicate stall', { stalls: [0, 0], vendors: [], coins: 0 }],
    ['more copies of a vendor than held', { stalls: [], vendors: ['toys', 'toys'], coins: 0 }],
    ['more coins than held', { stalls: [], vendors: [], coins: 1001 }],
    ['negative coins', { stalls: [], vendors: [], coins: -1 }],
    ['fractional coins', { stalls: [], vendors: [], coins: 0.5 }],
  ] as const)('rejects %s', (_, bundle) => {
    expect(holds(makeState(), '0', { ...bundle, stalls: [...bundle.stalls], vendors: [...bundle.vendors] })).toBe(false);
  });
});

describe('transfer', () => {
  it('moves stalls, vendors and coins', () => {
    const G = makeState();
    transfer(G, '0', '1', { stalls: [0], vendors: ['tea'], coins: 300 });
    expect(G.stalls[0]?.owner).toBe('1');
    expect(G.players['0']).toEqual({ coins: 700, vendors: ['tea', 'toys'] });
    expect(G.players['1']).toEqual({ coins: 800, vendors: ['fruit', 'tea'] });
  });
});
