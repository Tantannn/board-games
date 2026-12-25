import { describe, expect, it } from 'vitest';
import { sealedMoves } from '../moves/moves';
import { createGame, finishTurn, seatOf, type Rng } from '../flow/round';
import { buildDeck, parseEdition, tokensToWin } from '../rules/deckLogic';
import type { CardId } from '../constants';
import type { SealedState } from '../types';

const rng: Rng = { Shuffle: (a) => a, Die: () => 1 };
const call = (G: SealedState, name: keyof typeof sealedMoves, playerID: string, ...args: unknown[]) =>
  (sealedMoves[name].move as (c: unknown, ...a: unknown[]) => unknown)({ G, playerID, random: rng }, ...args);

/** First player holds `mine` (already drawn), the others one card each; the deck is `deck` (top last). */
const table = (mine: CardId[], others: CardId[], deck: CardId[] = ['guard', 'guard', 'guard']): SealedState => {
  const G = createGame(['0', '1', '2'].slice(0, others.length + 1), 'full', rng);
  G.seats['0']!.hand = [...mine];
  others.forEach((c, i) => { G.seats[String(i + 1)]!.hand = [c]; });
  G.deck = [...deck];
  G.stage = { kind: 'turn', actor: '0' };
  return G;
};

describe('sealed letters rules', () => {
  it('builds 21 cards, or 16 for the classic edition', () => {
    expect(buildDeck('full')).toHaveLength(21);
    expect(buildDeck('classic')).toHaveLength(16);
    expect(parseEdition({ edition: 'classic' }, 5)).toBe('full');
    expect(tokensToWin('full', 4)).toBe(4);
    expect(tokensToWin('classic', 2)).toBe(7);
  });

  it('a duel shows 3 cards faceup and keeps one aside', () => {
    const G = createGame(['0', '1'], 'full', rng);
    expect(G.faceUp).toHaveLength(3);
    expect(G.setAside).not.toBeNull();
    // 21 cards: 1 aside, 3 faceup, 2 in hands, 1 drawn by the first player.
    expect(G.deck).toHaveLength(14);
  });

  it('a right Guard guess eliminates; a wrong guess does nothing', () => {
    const G = table(['guard', 'priest'], ['baron', 'king']);
    expect(call(G, 'play', '0', 0, '1', 'guard')).toBe('INVALID_MOVE');
    call(G, 'play', '0', 0, '1', 'baron');
    expect(seatOf(G, '1').out).toBe(true);
    const H = table(['guard', 'priest'], ['baron', 'king']);
    call(H, 'play', '0', 0, '1', 'king');
    expect(seatOf(H, '1').out).toBe(false);
    expect(H.stage).toEqual({ kind: 'turn', actor: '1' });
  });

  it('the Countess is forced with a King or Prince', () => {
    const G = table(['countess', 'king'], ['baron']);
    expect(call(G, 'play', '0', 1, '1')).toBe('INVALID_MOVE');
    call(G, 'play', '0', 0);
    expect(seatOf(G, '0').discards).toEqual(['countess']);
  });

  it('Handmaid blocks targeting until the next turn, then Prince must self-target', () => {
    const G = table(['handmaid', 'baron'], ['guard']);
    call(G, 'play', '0', 0);
    expect(seatOf(G, '0').protectedUntilTurn).toBe(true);
    expect(G.stage).toEqual({ kind: 'turn', actor: '1' });
    call(G, 'play', '1', 0, '0', 'priest');
    expect(G.log.some((e) => e.kind === 'noEffect')).toBe(true);
    const H = table(['prince', 'baron'], ['handmaid']);
    H.seats['1']!.protectedUntilTurn = true;
    expect(call(H, 'play', '0', 0, '1')).toBe('INVALID_MOVE');
    call(H, 'play', '0', 0, '0');
    expect(seatOf(H, '0').discards).toEqual(['prince', 'baron']);
  });

  it('Baron removes the lower card; a tie removes nobody', () => {
    const G = table(['baron', 'king'], ['priest']);
    call(G, 'play', '0', 0, '1');
    expect(seatOf(G, '1').out).toBe(true);
    const H = table(['baron', 'priest'], ['priest']);
    call(H, 'play', '0', 0, '1');
    expect(seatOf(H, '0').out || seatOf(H, '1').out).toBe(false);
    expect(H.peeks).toHaveLength(2);
  });

  it('Prince forces a Princess out, and draws the set-aside card on an empty deck', () => {
    const G = table(['prince', 'guard'], ['princess']);
    call(G, 'play', '0', 0, '1');
    expect(seatOf(G, '1').out).toBe(true);
    const H = table(['prince', 'guard'], ['priest', 'baron'], []);
    H.setAside = 'king';
    call(H, 'play', '0', 0, '1');
    expect(seatOf(H, '1').hand).toEqual(['king']);
    expect(H.setAside).toBeNull();
  });

  it('King swaps hands; playing the Princess eliminates you', () => {
    const G = table(['king', 'guard'], ['priest']);
    call(G, 'play', '0', 0, '1');
    expect(seatOf(G, '0').hand).toEqual(['priest']);
    expect(seatOf(G, '1').hand).toEqual(['guard', ...(seatOf(G, '1').hand.slice(1))]);
    const H = table(['princess', 'guard'], ['priest']);
    call(H, 'play', '0', 0);
    expect(seatOf(H, '0').out).toBe(true);
  });

  it('Chancellor keeps one card and sends two to the bottom in order', () => {
    const G = table(['chancellor', 'guard'], ['priest'], ['baron', 'king', 'prince']);
    call(G, 'play', '0', 0);
    expect(G.stage).toEqual({ kind: 'chancellor', actor: '0' });
    expect(seatOf(G, '0').hand).toEqual(['guard', 'prince', 'king']);
    expect(call(G, 'chancellor', '0', 0, [1])).toBe('INVALID_MOVE');
    call(G, 'chancellor', '0', 2, [0, 1]);
    expect(seatOf(G, '0').hand).toEqual(['king']);
    expect(G.deck.slice(0, 2)).toEqual(['prince', 'guard']);
    expect(G.stage).toEqual({ kind: 'turn', actor: '1' });
  });

  it('last player standing takes the round and a lone Spy earns a bonus token', () => {
    const G = table(['spy', 'guard'], ['baron']);
    call(G, 'play', '0', 0);
    call(G, 'play', '1', 1);
    expect(G.stage.kind).toBe('turn');
    const H = table(['spy', 'guard'], ['baron']);
    call(H, 'play', '0', 0);
    H.seats['1']!.hand = ['priest', 'baron'];
    call(H, 'play', '1', 1, '0');
    // Player 0 holds guard; baron compare: priest(2) vs guard(1) -> player 0 is out
    expect(seatOf(H, '0').out).toBe(true);
    expect(H.tokens['1']).toBe(1);
    expect(H.stage.kind).toBe('roundOver');
  });

  it('showdown on an empty deck: highest card wins, ties all score', () => {
    const G = table(['guard', 'guard'], ['king', 'king'], ['guard']);
    call(G, 'play', '0', 0, '1', 'priest');
    expect(G.deck).toEqual([]);
    call(G, 'play', '1', 1, '0', 'priest');
    // Player 1 drew the last card, so the round ends when that turn ends.
    expect(G.stage.kind).toBe('roundOver');
    expect(G.summary?.reason).toBe('showdown');
    expect(G.summary?.winners).toEqual(['1', '2']);
  });

  it('the classic tie-break sums the classic card values', () => {
    const showdown = (first: CardId[], second: CardId[]): string[] | undefined => {
      const G = createGame(['0', '1'], 'classic', rng);
      [first, second].forEach((discards, i) => { Object.assign(seatOf(G, String(i)), { hand: ['guard'], discards }); });
      G.deck = [];
      finishTurn(G, '0');
      return G.summary?.winners;
    };
    expect(showdown(['king', 'countess'], ['prince', 'prince', 'handmaid'])).toEqual(['1']); // 13 vs 14
    expect(showdown(['king'], ['prince', 'guard'])).toEqual(['0', '1']); // 6 vs 6
  });
});
