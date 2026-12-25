import { describe, expect, it } from 'vitest';
import { Client } from 'boardgame.io/client';
import { Caravan } from '../game';
import { hintFor } from '../table/hintLogic';
import type { CaravanView, Stage } from '../types';

const view = (over: Partial<CaravanView>): CaravanView => {
  const G = Client({ game: Caravan, numPlayers: 3, playerID: '0' }).getState()?.G as unknown as CaravanView;
  return { ...G, ...over };
};
const auction = (over: Partial<Extract<Stage, { kind: 'auction' }>>): Stage =>
  ({ kind: 'auction', trigger: '1', voluntary: true, order: ['0', '1', '2'], step: 0, high: null, ...over });

describe('caravan next step', () => {
  it('names Draw and Ring on a turn, only Ring when the bag is empty', () => {
    const stage: Stage = { kind: 'turn', actor: '0' };
    expect(hintFor(view({ stage }), '0')).toMatchObject({ kind: 'do', text: expect.stringContaining('Draw a tile') });
    expect(hintFor(view({ stage, bagSize: 0 }), '0')).toMatchObject({ text: expect.not.stringContaining('Draw a tile') });
    expect(hintFor(view({ stage }), '1')).toEqual({ kind: 'wait' });
  });

  it('never suggests a Pass the ringer cannot make', () => {
    expect(hintFor(view({ stage: auction({ trigger: '0' }) }), '0')).toMatchObject({ steps: ['seal', 'bid'] });
    expect(hintFor(view({ stage: auction({}) }), '0')).toMatchObject({ steps: [['seal', 'pass'], 'bid'] });
  });

  it('says to pass when no Seal beats the high bid', () => {
    const G = view({ stage: auction({ high: { player: '1', seal: 99 } }) });
    expect(hintFor(G, '0')).toMatchObject({ steps: ['pass'] });
  });
});
