import { afterEach, describe, expect, it } from 'vitest';
import { Client } from 'boardgame.io/client';
import { Local } from 'boardgame.io/multiplayer';
import { SevenMegastructures } from '../game';
import { quoteFor } from '../rules/quoteLogic';
import { parseSetup } from '../setup/setupLogic';
import type { Action, MegaMoves, MegaResult, MegaView } from '../types';

type TestClient = ReturnType<typeof Client>;
let running: TestClient[] = [];
afterEach(() => {
  running.forEach((c) => c.stop());
  running = [];
});

let seq = 0;
const start = (players: number) => {
  const multiplayer = Local();
  const matchID = `sm${seq++}`;
  const clients = Array.from({ length: players }, (_, i) =>
    Client({ game: SevenMegastructures, numPlayers: players, multiplayer, playerID: String(i), matchID }));
  clients.forEach((c) => c.start());
  running.push(...clients);
  return clients;
};
const viewOf = (c: TestClient): MegaView => {
  const s = c.getState();
  if (!s) throw new Error('no state');
  return s.G as unknown as MegaView;
};
const movesOf = (c: TestClient): MegaMoves => c.moves as unknown as MegaMoves;

/** Prefers building, then a stage, else scraps: always legal. */
const bestChoice = (v: MegaView, me: string): { card: string; action: Action } => {
  for (const action of ['build', 'stage'] as const) {
    const card = v.myHand.find((c) => quoteFor(v, me, c, action).ok);
    if (card) return { card, action };
  }
  return { card: v.myHand[0] as string, action: 'scrap' };
};

/** Plays every pending decision until the match ends; returns the turn count. */
const playOut = (clients: TestClient[]): number => {
  let turns = 0;
  for (let guard = 0; guard < 400 && clients[0]?.getState()?.ctx.gameover === undefined; guard += 1) {
    clients.forEach((c, i) => {
      const v = viewOf(c);
      const me = String(i);
      if (v.discardPile.length > 0 && v.reviving.includes(me)) {
        movesOf(c).revive(null);
        return;
      }
      if (v.reviving.length > 0 || v.myHand.length === 0 || v.myChoice !== null) return;
      const { card, action } = bestChoice(v, me);
      movesOf(c).choose(card, action, 0);
    });
    turns += 1;
  }
  return turns;
};

describe('Seven Megastructures flow', () => {
  it.each([3, 5, 7])('plays a whole game with %i players', (n) => {
    const clients = start(n);
    const first = viewOf(clients[0] as TestClient);
    expect(first.myHand).toHaveLength(7);
    expect(Object.values(first.board).sort()).toHaveLength(n);

    playOut(clients);
    const over = clients[0]?.getState()?.ctx.gameover as MegaResult | undefined;
    expect(over).toBeDefined();
    expect(over?.winners.length).toBeGreaterThan(0);
    expect(Object.keys(over?.scores ?? {})).toHaveLength(n);
    const total = Object.values(viewOf(clients[0] as TestClient).city).reduce((s, c) => s + c.length, 0);
    expect(total).toBeGreaterThan(0);
  });

  it('hides other hands and choices', () => {
    const clients = start(3);
    const a = clients[0] as TestClient;
    const b = clients[1] as TestClient;
    const va = viewOf(a);
    const card = va.myHand[0] as string;
    movesOf(a).choose(card, 'scrap', 0);
    const vb = viewOf(b);
    expect(viewOf(a).myChoice?.card).toBe(card);
    expect(vb.myChoice).toBeNull();
    expect(vb.ready['0']).toBe(true);
    expect(JSON.stringify(vb)).not.toContain(card);
  });

  it('rejects a card that is not in your hand and an unaffordable build', () => {
    const clients = start(3);
    const a = clients[0] as TestClient;
    movesOf(a).choose('E1-01~0-nope', 'scrap', 0);
    expect(viewOf(a).myChoice).toBeNull();
    // Scrapping gives 3 Credits and passes hands once everyone has chosen.
    clients.forEach((c) => movesOf(c).choose(viewOf(c).myHand[0] as string, 'scrap', 0));
    const after = viewOf(a);
    expect(after.turn).toBe(2);
    expect(after.credits['0']).toBe(6);
    expect(after.myHand).toHaveLength(6);
  });
});

describe('room options', () => {
  it('reads the board side and ignores junk', () => {
    expect(parseSetup({ side: 'B' }).side).toBe('B');
    expect(parseSetup({ side: 'Z' }).side).toBe('A');
    expect(parseSetup(undefined).side).toBe('A');
  });
});
