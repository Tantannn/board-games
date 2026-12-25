import { describe, expect, it } from 'vitest';
import { Client } from 'boardgame.io/client';
import { CrownAndDagger } from '../game';
import { hintFor } from '../table/hintLogic';
import type { CrownView, Stage } from '../types';

const view = (stage: Stage, coins = 2): CrownView => {
  const G = Client({ game: CrownAndDagger, numPlayers: 3, playerID: '0' }).getState()?.G as unknown as CrownView;
  const mine = G.nobles['0'];
  if (!mine) throw new Error('no seat');
  return { ...G, stage, nobles: { ...G.nobles, 0: { ...mine, coins } } };
};

describe('crown and dagger next step', () => {
  it('names Usurp when it is forced', () => {
    const stage: Stage = { kind: 'declare', actor: '0' };
    expect(hintFor(view(stage), '0')).toMatchObject({ kind: 'do', text: expect.not.stringContaining('Usurp') });
    expect(hintFor(view(stage, 10), '0')).toMatchObject({ text: expect.stringContaining('Usurp') });
    expect(hintFor(view(stage), '1')).toEqual({ kind: 'wait' });
  });

  it('asks only the players who still have to answer', () => {
    const G = view({ kind: 'challengeAction', actor: '1', action: 'tax', target: null, pending: ['0'] });
    expect(hintFor(G, '0')).toMatchObject({ steps: ['answer'] });
    expect(hintFor(G, '2')).toEqual({ kind: 'wait' });
  });
});
