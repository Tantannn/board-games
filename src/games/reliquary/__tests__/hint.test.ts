import { describe, expect, it } from 'vitest';
import { Client } from 'boardgame.io/client';
import { Reliquary } from '../game';
import { hintFor } from '../table/hintLogic';
import type { ReliquaryView, Stage } from '../types';

const view = (stage: Stage): ReliquaryView => {
  const G = Client({ game: Reliquary, numPlayers: 3, playerID: '0' }).getState()?.G as unknown as ReliquaryView;
  return { ...G, stage };
};
const lot = { seller: '1', cards: [0] };

describe('reliquary next step', () => {
  it('the leader and those who passed have nothing to do in an open auction', () => {
    const open = (player: string, amount: number, passed: string[]): Stage => ({ kind: 'open', ...lot, high: { player, amount }, passed });
    expect(hintFor(view(open('0', 5, [])), '0')).toEqual({ kind: 'wait' });
    expect(hintFor(view(open('1', 5, ['0'])), '0')).toEqual({ kind: 'wait' });
    expect(hintFor(view(open('1', 5, [])), '0')).toMatchObject({ kind: 'do', steps: [['amount', 'pass']] });
  });

  it('says to pass when the price is out of reach', () => {
    expect(hintFor(view({ kind: 'offer', ...lot, price: 9999, queue: ['0'] }), '0')).toMatchObject({ steps: ['pass'] });
    expect(hintFor(view({ kind: 'offer', ...lot, price: 1, queue: ['0'] }), '0')).toMatchObject({ steps: [['buy', 'pass']] });
  });
});
