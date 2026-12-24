import { describe, expect, it } from 'vitest';
import { crownMoves } from '../moves/moves';
import { createGame, type Rng } from '../flow/flow';
import { legalDeclare } from '../rules/ruleLogic';
import type { Role } from '../constants';
import type { CrownState } from '../types';

const rng: Rng = { Shuffle: (a) => a, Die: () => 1 };
const call = (G: CrownState, name: keyof typeof crownMoves, playerID: string, ...args: unknown[]) =>
  (crownMoves[name].move as (c: unknown, ...a: unknown[]) => unknown)({ G, playerID, random: rng }, ...args);

const game = (hands: Role[][]): CrownState => {
  const G = createGame(hands.map((_, i) => String(i)), rng);
  hands.forEach((h, i) => { G.nobles[String(i)]!.cards = h.map((role) => ({ role, revealed: false })); });
  G.stage = { kind: 'declare', actor: '0' };
  return G;
};
const open = (G: CrownState, id: string) => G.nobles[id]!.cards.filter((c) => !c.revealed).length;

describe('crown and dagger rules', () => {
  it('starts with 2 gold, or 1 gold for two players', () => {
    expect(createGame(['0', '1', '2'], rng).nobles['0']?.coins).toBe(2);
    const duel = createGame(['0', '1'], rng);
    expect(duel.nobles['0']?.coins).toBe(1);
    expect(duel.treasury).toBe(48);
  });

  it('tax by a real Duke pays 3 after everyone passes', () => {
    const G = game([['duke', 'queen'], ['knight', 'knight'], ['envoy', 'envoy']]);
    call(G, 'declare', '0', 'tax');
    call(G, 'pass', '1');
    call(G, 'pass', '2');
    expect(G.nobles['0']?.coins).toBe(5);
    expect(G.stage).toEqual({ kind: 'declare', actor: '1' });
  });

  it('a caught bluff costs the claimant an Influence and refunds the Assassin gold', () => {
    const G = game([['duke', 'duke'], ['knight', 'knight'], ['envoy', 'envoy']]);
    G.nobles['0']!.coins = 4;
    call(G, 'declare', '0', 'assassinate', '1');
    expect(G.nobles['0']?.coins).toBe(1);
    call(G, 'challenge', '2');
    expect(G.stage.kind).toBe('lose');
    call(G, 'lose', '0', 0);
    expect(G.nobles['0']?.coins).toBe(4);
    expect(open(G, '0')).toBe(1);
    expect(G.stage).toEqual({ kind: 'declare', actor: '1' });
  });

  it('a proven claim costs the challenger an Influence and the action stands', () => {
    const G = game([['duke', 'queen'], ['knight', 'knight'], ['envoy', 'envoy']]);
    call(G, 'declare', '0', 'tax');
    call(G, 'challenge', '1');
    call(G, 'lose', '1', 1);
    expect(open(G, '1')).toBe(1);
    // One challenge settles the claim; Tax has no block window, so it resolves at once.
    expect(G.nobles['0']?.coins).toBe(5);
    expect(G.stage).toEqual({ kind: 'declare', actor: '1' });
  });

  it('the targeted player blocks Assassinate with the Queen; the gold stays spent', () => {
    const G = game([['assassin', 'duke'], ['queen', 'knight'], ['envoy', 'envoy']]);
    G.nobles['0']!.coins = 3;
    call(G, 'declare', '0', 'assassinate', '1');
    call(G, 'pass', '1');
    call(G, 'pass', '2');
    expect(G.stage.kind).toBe('block');
    expect(call(G, 'block', '2', 'queen')).toBe('INVALID_MOVE');
    call(G, 'block', '1', 'queen');
    call(G, 'pass', '0');
    call(G, 'pass', '2');
    expect(open(G, '1')).toBe(2);
    expect(G.nobles['0']?.coins).toBe(0);
    expect(G.stage).toEqual({ kind: 'declare', actor: '1' });
  });

  it('a bluffed block fails and the Assassination lands, double loss', () => {
    const G = game([['assassin', 'duke'], ['knight', 'knight'], ['envoy', 'envoy']]);
    G.nobles['0']!.coins = 3;
    call(G, 'declare', '0', 'assassinate', '1');
    call(G, 'pass', '1');
    call(G, 'pass', '2');
    call(G, 'block', '1', 'queen');
    call(G, 'challenge', '0');
    call(G, 'lose', '1', 0);
    // The second card falls to the Assassination at once: the noble is exiled.
    expect(open(G, '1')).toBe(0);
    expect(G.stage).toEqual({ kind: 'declare', actor: '2' });
  });

  it('forces Usurp at 10 gold and charges 7', () => {
    const G = game([['duke', 'queen'], ['knight', 'knight']]);
    G.nobles['0']!.coins = 10;
    expect(legalDeclare(G, '0', 'stipend', null)).toBe(false);
    expect(call(G, 'declare', '0', 'tax')).toBe('INVALID_MOVE');
    call(G, 'declare', '0', 'usurp', '1');
    expect(G.nobles['0']?.coins).toBe(3);
    call(G, 'lose', '1', 0);
    expect(open(G, '1')).toBe(1);
  });

  it('plunder takes up to 2; a Duke can veto Tavern Tribute', () => {
    const G = game([['duke', 'queen'], ['knight', 'knight'], ['envoy', 'envoy']]);
    G.nobles['1']!.coins = 1;
    call(G, 'declare', '0', 'plunder', '1');
    call(G, 'pass', '1'); call(G, 'pass', '2');
    call(G, 'pass', '1');
    expect(G.nobles['0']?.coins).toBe(3);
    expect(G.nobles['1']?.coins).toBe(0);
    call(G, 'declare', '1', 'tribute');
    call(G, 'block', '2', 'duke');
    call(G, 'pass', '0'); call(G, 'pass', '1');
    expect(G.nobles['1']?.coins).toBe(0);
  });

  it('exchange keeps as many cards as the player has active', () => {
    const G = game([['duke', 'queen'], ['knight', 'knight']]);
    G.deck = ['assassin', 'envoy', 'duke'];
    call(G, 'declare', '0', 'exchange');
    call(G, 'pass', '1');
    expect(G.stage.kind).toBe('exchange');
    expect(call(G, 'exchange', '0', [0])).toBe('INVALID_MOVE');
    call(G, 'exchange', '0', [2, 3]);
    expect(G.nobles['0']?.cards.map((c) => c.role)).toEqual(['duke', 'envoy']);
    expect(G.deck.length).toBe(3);
  });

  it('the last House with a face-down card wins', () => {
    const G = game([['duke', 'queen'], ['knight', 'knight']]);
    G.nobles['0']!.coins = 7;
    G.nobles['1']!.cards[0]!.revealed = true;
    call(G, 'declare', '0', 'usurp', '1');
    expect(G.stage.kind).toBe('over');
  });
});
