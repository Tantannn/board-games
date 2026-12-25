import { describe, expect, it } from 'vitest';
import { Client } from 'boardgame.io/client';
import { NightMarket } from '../game';
import { emptyPlotsOf, hintFor } from '../status/hintLogic';
import type { NightMarketView, TradeOffer } from '../types';

const view = (over: Partial<NightMarketView> = {}): NightMarketView => {
  const G = Client({ game: NightMarket, numPlayers: 3, playerID: '0' }).getState()?.G as unknown as NightMarketView;
  return { ...G, ...over };
};
const nothing = { stalls: [], vendors: [], coins: 0 };
const offer = (to: string | null): TradeOffer => ({ id: 1, from: '1', to, give: nothing, get: nothing });

describe('night market next step', () => {
  it('claims until the plots are locked in', () => {
    expect(hintFor(view(), '0')).toMatchObject({ kind: 'do', steps: ['deed', 'keep'] });
    expect(hintFor(view({ myPicks: [1] }), '0')).toEqual({ kind: 'wait' });
  });

  it('an offer made to me comes first, even when I am ready; an open one does not', () => {
    expect(hintFor(view({ stage: 'trade', ready: ['0'], offers: [offer('0')] }), '0')).toMatchObject({ steps: ['respond'] });
    expect(hintFor(view({ stage: 'trade', ready: ['0'], offers: [offer(null)] }), '0')).toEqual({ kind: 'wait' });
  });

  it('building ends when no tile or no empty plot is left', () => {
    const G = view({ stage: 'place', placeOrder: ['0', '1', '2'], placing: 0 });
    expect(hintFor(G, '0')).toMatchObject({ steps: ['donePlacing'] });
    const mine = G.players['0'];
    if (!mine) throw new Error('no seat');
    const stalls = G.stalls.map((s, i) => (i === 4 ? { ...s, owner: '0' } : s));
    const ready: NightMarketView = { ...G, stalls, players: { ...G.players, 0: { ...mine, vendors: ['satay'] } } };
    expect(emptyPlotsOf(stalls, '0')).toEqual([4]);
    expect(hintFor(ready, '0')).toMatchObject({ steps: ['tile', 'lot'] });
  });

  it('is hidden after quitting', () => {
    expect(hintFor(view({ left: ['0'] }), '0')).toBeNull();
  });
});
