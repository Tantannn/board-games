import { describe, expect, it } from 'vitest';
import { startTurn } from '../flow/turn';
import { hintFor } from '../table/hintLogic';
import { toView } from '../view';
import { blankGame } from './helpers';

describe('embergate next step', () => {
  it('the Initiative holder may lead or pass; the others wait', () => {
    const G = blankGame();
    G.actor = '0';
    expect(hintFor(toView(G, '0'), '0')).toMatchObject({ kind: 'do', steps: [['hand', 'pass'], 'mode'] });
    expect(hintFor(toView(G, '1'), '1')).toEqual({ kind: 'wait' });
  });

  it('counts the actions left, then points at End turn', () => {
    const G = blankGame();
    startTurn(G, '0', 'lead', 'warfare', 2);
    expect(hintFor(toView(G, '0'), '0')).toMatchObject({ text: expect.stringContaining('2'), steps: ['kind', 'run'] });
    if (G.turn) G.turn.pips = 0;
    expect(hintFor(toView(G, '0'), '0')).toMatchObject({ steps: ['endTurn'] });
  });
});
