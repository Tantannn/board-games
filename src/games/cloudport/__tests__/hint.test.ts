import { describe, expect, it } from 'vitest';
import { Client } from 'boardgame.io/client';
import { Cloudport } from '../game';
import { hintFor } from '../table/hintLogic';
import type { CloudportView, Stage } from '../types';

const view = (stage: Stage, cash = 30): CloudportView => {
  const G = Client({ game: Cloudport, numPlayers: 3, playerID: '0' }).getState()?.G as unknown as CloudportView;
  return { ...G, stage, cash: { ...G.cash, 0: cash } };
};

describe('cloudport next step', () => {
  it('waits for the acting player', () => {
    const G = view({ kind: 'roll', actor: '1' });
    expect(hintFor(G, '0')).toEqual({ kind: 'wait' });
    expect(hintFor(G, '1')).toMatchObject({ kind: 'do', steps: ['roll'] });
  });

  it('offers Skip only when the Agent may stay out', () => {
    const stage: Stage = { kind: 'place', actor: '0', queue: ['0'] };
    expect(hintFor(view(stage), '0')).toMatchObject({ steps: ['spot'] });
    expect(hintFor(view(stage, 0), '0')).toMatchObject({ steps: [['spot', 'skip']] });
  });

  it('is hidden for spectators and after the game', () => {
    expect(hintFor(view({ kind: 'roll', actor: '1' }), '')).toBeNull();
    expect(hintFor(view({ kind: 'over' }), '0')).toBeNull();
  });
});
