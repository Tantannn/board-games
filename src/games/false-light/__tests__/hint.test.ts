import { describe, expect, it } from 'vitest';
import { Client } from 'boardgame.io/client';
import { FalseLight } from '../game';
import { hintFor } from '../table/hintLogic';
import type { LightView, Power, PublicStage } from '../types';

const view = (stage: PublicStage): LightView => {
  const G = Client({ game: FalseLight, numPlayers: 3, playerID: '0' }).getState()?.G as unknown as LightView;
  return { ...G, stage };
};
const night = (power: Power | null): PublicStage => ({ kind: 'night', steps: ['lamplighter'], step: 0, endsAt: 0, power });

describe('false light next step', () => {
  it('a sleeping player gets the same line whoever is awake', () => {
    expect(hintFor(view(night(null)), '0')).toEqual({ kind: 'wait' });
  });

  it('names the cards and the button of the power', () => {
    expect(hintFor(view(night('look')), '0')).toMatchObject({ kind: 'do', text: expect.stringContaining('two tide cards'), steps: ['card', 'send'] });
    expect(hintFor(view(night('steal')), '0')).toMatchObject({ text: expect.stringContaining('Swap and look') });
  });

  it('stops after the vote; spectators see nothing', () => {
    const vote = (myVote: string | null): PublicStage => ({ kind: 'vote', endsAt: 0, voted: [], myVote });
    expect(hintFor(view(vote(null)), '0')).toMatchObject({ steps: ['card', 'send'] });
    expect(hintFor(view(vote('1')), '0')).toEqual({ kind: 'wait' });
    expect(hintFor(view(vote(null)), null)).toBeNull();
  });
});
