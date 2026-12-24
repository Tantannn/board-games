import { afterEach, describe, expect, it, vi } from 'vitest';
import { Client } from 'boardgame.io/client';
import { Local } from 'boardgame.io/multiplayer';
import { SealedLetters } from '../game';
import { CARD_IDS, CLASSIC_COUNTS, FULL_COUNTS, type CardId, type Edition } from '../constants';
import { createGame, goalOf, seatOf, startRound } from '../flow/round';
import { countessForced, legalPlay, resolvePlay, targetable, validChoice } from '../rules/effects';
import type { SealedMoves, SealedState, SealedView } from '../types';

type TestClient = ReturnType<typeof Client>;
let running: TestClient[] = [];
afterEach(() => { running.forEach((c) => c.stop()); running = []; vi.restoreAllMocks(); });

let seed = 20261224;
const rand = (n: number): number => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 65536) % n; };
const pick = <T,>(xs: readonly T[]): T | undefined => xs[rand(xs.length)];
const shuffle = <T,>(xs: T[]): T[] => {
  for (let i = xs.length - 1; i > 0; i -= 1) {
    const j = rand(i + 1);
    [xs[i], xs[j]] = [xs[j] as T, xs[i] as T];
  }
  return xs;
};

interface Play { index: number; target?: string; guess?: CardId }

const stageOf = (g: SealedState) => g.stage;

/** Every legal (card, target, guess) for the current hand. */
const legalPlays = (G: SealedState, me: string): Play[] => {
  const hand = seatOf(G, me).hand;
  const out: Play[] = [];
  hand.forEach((card, index) => {
    if (!legalPlay(G, me, index)) return;
    const targets: (string | undefined)[] = [undefined, ...targetable(G, me), me];
    for (const target of targets) {
      for (const guess of [undefined, ...CARD_IDS]) {
        if (validChoice(G, me, card, target, guess) === null) continue;
        out.push({ index, ...(target === undefined ? {} : { target }), ...(guess === undefined ? {} : { guess }) });
      }
    }
  });
  return out;
};

const deckSize = (edition: Edition): number => Object.values(edition === 'classic' ? CLASSIC_COUNTS : FULL_COUNTS).reduce<number>((a, b) => a + b, 0);

/** Cards the table can account for. The set-aside card is hidden, so one may be missing. */
const visibleCards = (G: SealedView, hands: number): number =>
  G.deckSize + G.faceUp.length + hands + Object.values(G.seats).reduce((n, s) => n + s.discards.length, 0);

describe('sealed letters bot stress (full deck, over the wire)', () => {
  it.each([2, 3, 4, 5, 6])('%i players: 40 random games keep every card accounted for', (players) => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const played: Record<string, number> = {};
    let rounds = 0;
    for (let game = 0; game < 40; game += 1) {
      const multiplayer = Local();
      const clients = Array.from({ length: players }, (_, i) =>
        Client({ game: SealedLetters, numPlayers: players, multiplayer, playerID: String(i), matchID: `sl${players}-${game}` }));
      clients.forEach((c) => c.start());
      running.push(...clients);
      for (let steps = 0; clients[0]?.getState()?.ctx.gameover === undefined; steps += 1) {
        expect(steps, 'game too long').toBeLessThan(8000);
        let moved = false;
        for (const c of clients) {
          const G = c.getState()?.G as unknown as SealedView;
          const me = c.playerID ?? '';
          const m = c.moves as unknown as SealedMoves;
          const s = G.stage;
          if (s.kind === 'roundOver') { m.nextRound(); moved = true; rounds += 1; break; }
          if (s.kind === 'chancellor' && s.actor === me) {
            const keep = rand(G.myHand.length);
            const rest = shuffle(G.myHand.map((_, i) => i).filter((i) => i !== keep));
            m.chancellor(keep, rest);
            moved = true;
            break;
          }
          if (s.kind === 'turn' && s.actor === me) {
            const world = { ...G, seats: Object.fromEntries(Object.entries(G.seats).map(([id, seat]) => [id, { ...seat, hand: id === me ? G.myHand : [] }])) } as unknown as SealedState;
            const choice = pick(legalPlays(world, me));
            expect(choice, 'a legal play always exists').toBeDefined();
            const card = G.myHand[(choice as Play).index] as CardId;
            played[card] = (played[card] ?? 0) + 1;
            m.play((choice as Play).index, (choice as Play).target, (choice as Play).guess);
            moved = true;
            break;
          }
        }
        const G = clients[0]?.getState()?.G as unknown as SealedView;
        if (G.stage.kind !== 'over') {
          expect(moved, `stuck in stage ${JSON.stringify(G.stage)}`).toBe(true);
          const hands = Object.values(G.seats).reduce((n, s) => n + s.handSize, 0);
          const seen = visibleCards(G, hands);
          const total = deckSize(G.edition);
          expect([total - 1, total], `card count ${seen}`).toContain(seen);
          for (const t of Object.values(G.tokens)) expect(t).toBeLessThanOrEqual(G.goal + 1);
        }
      }
      const over = (clients[0] as TestClient).getState()?.ctx.gameover as { winners: string[] };
      const G = (clients[0] as TestClient).getState()?.G as unknown as SealedView;
      expect(over.winners.length).toBeGreaterThan(0);
      for (const w of over.winners) expect(G.tokens[w]).toBeGreaterThanOrEqual(G.goal);
      clients.forEach((c) => c.stop());
      running = [];
    }
    const invalid = errors.mock.calls.filter((a) => String(a[0]).includes('invalid move'));
    console.info(`[sealed ${players}p] 40 games, ${rounds} rounds, plays ${JSON.stringify(played)}, invalid moves ${invalid.length}`);
    expect(invalid).toHaveLength(0);
    expect(Object.keys(played).length, 'every card gets played at least once').toBeGreaterThanOrEqual(players === 2 ? 8 : 9);
  });
});

describe('sealed letters bot stress (engine only, both editions)', () => {
  const rng = { Shuffle: shuffle, Die: (n: number) => 1 + rand(n) };

  it.each([['full', 2], ['full', 4], ['full', 6], ['classic', 2], ['classic', 3], ['classic', 4]] as const)(
    '%s edition, %i players: 300 games end with a legal winner', (edition, players) => {
      const order = Array.from({ length: players }, (_, i) => String(i));
      for (let game = 0; game < 300; game += 1) {
        const G = createGame(order, edition, rng);
        for (let steps = 0; G.stage.kind !== 'over'; steps += 1) {
          expect(steps, 'game too long').toBeLessThan(4000);
          const s = stageOf(G);
          if (s.kind === 'roundOver') {
            const winners = G.summary?.winners ?? [];
            startRound(G, rng, pick(winners) as string);
          } else if (s.kind === 'turn') {
            const hand = seatOf(G, s.actor).hand;
            expect(hand).toHaveLength(2);
            if (countessForced(hand)) expect(legalPlays(G, s.actor).every((p) => hand[p.index] === 'countess')).toBe(true);
            const p = pick(legalPlays(G, s.actor)) as Play;
            resolvePlay(G, s.actor, p.index, validChoice(G, s.actor, hand[p.index] as CardId, p.target, p.guess) as never);
          } else if (s.kind === 'chancellor') {
            const seat = seatOf(G, s.actor);
            const keep = rand(seat.hand.length);
            const cards = [...seat.hand];
            seat.hand = [cards[keep] as CardId];
            for (const c of shuffle(cards.filter((_, i) => i !== keep))) G.deck.unshift(c);
            // finishTurn is applied by the real move; here we only need a legal state to continue.
            G.stage = { kind: 'turn', actor: s.actor };
            seat.hand.push(G.deck.pop() as CardId);
          }
        }
        const goal = goalOf(G);
        expect(Math.max(...Object.values(G.tokens))).toBeGreaterThanOrEqual(goal);
        if (edition === 'classic') expect(G.deck.concat(G.faceUp).includes('spy')).toBe(false);
      }
    });
});
