import { describe, expect, it } from 'vitest';
import type { NightMarketState } from '../../types';
import { dealHolds, holds, isBundle, transfer } from '../offers/tradeLogic';

const makeState = (): NightMarketState => ({
  night: 1,
  stage: 'trade',
  stalls: [
    { owner: '0', vendor: null },
    { owner: '0', vendor: 'boba' },
    { owner: '1', vendor: null },
  ],
  players: {
    '0': { coins: 100, vendors: ['boba', 'boba', 'satay'] },
    '1': { coins: 50, vendors: ['guaBao'] },
  },
  vendorBag: [],
  plotDeck: [],
  dealt: {},
  picks: {},
  claimed: [],
  facedown: {},
  drawOrder: [],
  drawing: 0,
  lead: '0',
  placeOrder: [],
  placing: 0,
  offers: [],
  deals: [],
  nextOfferId: 1,
  ready: [],
  log: [],
  lastDraw: {},
  timer: { mode: 'off', seconds: { claim: 45, draw: 20, trade: 180, place: 60 } },
  clockStarted: true, phaseEndsAt: null,
  left: [],
});

describe('holds', () => {
  it('accepts owned plots (built too), held tiles and affordable coins', () => {
    expect(holds(makeState(), '0', { stalls: [0, 1], vendors: ['boba', 'boba'], coins: 100 })).toBe(true);
  });

  it.each([
    ['stall owned by someone else', { stalls: [2], vendors: [], coins: 0 }],
    ['duplicate stall', { stalls: [0, 0], vendors: [], coins: 0 }],
    ['more copies of a vendor than held', { stalls: [], vendors: ['satay', 'satay'], coins: 0 }],
    ['more coins than held', { stalls: [], vendors: [], coins: 110 }],
    ['negative coins', { stalls: [], vendors: [], coins: -1 }],
    ['fractional coins', { stalls: [], vendors: [], coins: 0.5 }],
  ] as const)('rejects %s', (_, bundle) => {
    expect(holds(makeState(), '0', { ...bundle, stalls: [...bundle.stalls], vendors: [...bundle.vendors] })).toBe(false);
  });
});

describe('isBundle', () => {
  it('rejects negative coins', () => {
    expect(isBundle({ stalls: [], vendors: [], coins: 10 })).toBe(true);
    expect(isBundle({ stalls: [], vendors: [], coins: -10 })).toBe(false);
  });
});

describe('dealHolds', () => {
  const legs = [
    { from: '0', to: '1', give: { stalls: [], vendors: [], coins: 10 } },
    { from: '1', to: '0', give: { stalls: [2], vendors: [], coins: 60 } }, // '1' has 50
  ];

  it('checks coins only for players who agreed, plots for everyone', () => {
    expect(dealHolds(makeState(), legs, ['0'])).toBe(true);
    expect(dealHolds(makeState(), legs, ['0', '1'])).toBe(false);
    const G = makeState();
    G.stalls = [];
    expect(dealHolds(G, legs, ['0'])).toBe(false);
  });
});

describe('transfer', () => {
  it('moves stalls, vendors and coins', () => {
    const G = makeState();
    transfer(G, '0', '1', { stalls: [0], vendors: ['boba'], coins: 30 });
    expect(G.stalls[0]?.owner).toBe('1');
    expect(G.players['0']).toEqual({ coins: 70, vendors: ['boba', 'satay'] });
    expect(G.players['1']).toEqual({ coins: 80, vendors: ['guaBao', 'boba'] });
  });
});
