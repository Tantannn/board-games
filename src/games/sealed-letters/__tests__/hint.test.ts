import { describe, expect, it } from 'vitest';
import { Client } from 'boardgame.io/client';
import type { CardId } from '../constants';
import { SealedLetters } from '../game';
import { hintFor } from '../table/hintLogic';
import type { SealedView } from '../types';

const view = (stage: SealedView['stage'], myHand: CardId[]): SealedView => {
  const G = Client({ game: SealedLetters, numPlayers: 3, playerID: '0' }).getState()?.G as unknown as SealedView;
  return { ...G, stage, myHand };
};

describe('sealed letters next step', () => {
  it('names the forced card', () => {
    const turn: SealedView['stage'] = { kind: 'turn', actor: '0' };
    expect(hintFor(view(turn, ['guard', 'king']), '0')).toMatchObject({ steps: ['hand', 'target', 'guess', 'play'], text: expect.not.stringContaining('Dowager') });
    expect(hintFor(view(turn, ['countess', 'king']), '0')).toMatchObject({ text: expect.stringContaining('Dowager') });
    expect(hintFor(view(turn, ['guard']), '1')).toEqual({ kind: 'wait' });
  });

  it('everyone can start the next round; spectators see nothing', () => {
    expect(hintFor(view({ kind: 'roundOver' }, []), '2')).toMatchObject({ steps: ['nextRound'] });
    expect(hintFor(view({ kind: 'roundOver' }, []), '')).toBeNull();
  });
});
