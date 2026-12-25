import { describe, expect, it } from 'vitest';
import { Client } from 'boardgame.io/client';
import { BloomAndThorn } from '../game';
import { hintFor } from '../table/hintLogic';
import type { BloomView, Stage } from '../types';

const view = (stage: Stage): BloomView => {
  const G = Client({ game: BloomAndThorn, numPlayers: 3, playerID: '0' }).getState()?.G as unknown as BloomView;
  return { ...G, stage };
};

describe('bloom and thorn next step', () => {
  it('points at the hand, then Confirm, while a first disc is due', () => {
    const G = view({ kind: 'place', first: '1', pending: ['0', '1'] });
    expect(hintFor(G, '0')).toMatchObject({ kind: 'do', steps: ['hand', 'confirm'] });
    expect(hintFor(G, '1')).toEqual({ kind: 'wait' });
    expect(hintFor(G, '2')).toEqual({ kind: 'wait' });
  });

  it('offers a disc or a bid on a turn, only a bid with an empty hand', () => {
    const G = view({ kind: 'turn', actor: '0' });
    expect(hintFor(G, '0')).toMatchObject({ steps: [['hand', 'bid'], 'confirm'] });
    const mine = G.gardeners['0'];
    if (!mine) throw new Error('no seat');
    expect(hintFor({ ...G, gardeners: { ...G.gardeners, 0: { ...mine, hand: [], handCount: 0 } } }, '0')).toMatchObject({ steps: ['bid'] });
  });

  it('is hidden for spectators and after the game', () => {
    expect(hintFor(view({ kind: 'turn', actor: '0' }), '')).toBeNull();
    expect(hintFor(view({ kind: 'over', winner: '0' }), '0')).toBeNull();
  });
});
