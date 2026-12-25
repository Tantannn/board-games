import { describe, expect, it } from 'vitest';
import { Client } from 'boardgame.io/client';
import { SevenMegastructures } from '../game';
import { hintFor } from '../table/hintLogic';
import type { MegaView } from '../types';

const view = (over: Partial<MegaView> = {}): MegaView => {
  const G = Client({ game: SevenMegastructures, numPlayers: 3, playerID: '0' }).getState()?.G as unknown as MegaView;
  return { ...G, ...over };
};

describe('seven megastructures next step', () => {
  it('asks for a card until one is chosen', () => {
    const G = view();
    expect(hintFor(G, '0')).toMatchObject({ kind: 'do', steps: ['hand', 'action'] });
    expect(hintFor({ ...G, myChoice: { card: G.myHand[0] ?? '', action: 'scrap', pay: [0, 0], fee: 0 } }, '0')).toEqual({ kind: 'wait' });
  });

  it('reviving comes first; the end hides the line', () => {
    expect(hintFor(view({ reviving: ['0'] }), '0')).toMatchObject({ steps: [['hand', 'none'], 'confirm'] });
    expect(hintFor(view({ phase: 'over' }), '0')).toBeNull();
  });
});
