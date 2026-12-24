import { afterEach, describe, expect, it, vi } from 'vitest';
import { Client } from 'boardgame.io/client';
import { Local } from 'boardgame.io/multiplayer';
import { BloomAndThorn } from '../game';
import { canFlip, totalOnMats } from '../rules/ruleLogic';
import type { Disc } from '../constants';
import type { BloomMoves, BloomResult, BloomView } from '../types';

type TestClient = ReturnType<typeof Client>;
let running: TestClient[] = [];
afterEach(() => { running.forEach((c) => c.stop()); running = []; vi.restoreAllMocks(); });

let seed = 20261224;
const rand = (n: number): number => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 65536) % n; };
const pick = <T,>(xs: readonly T[]): T | undefined => xs[rand(xs.length)];
const view = (c: TestClient) => c.getState()?.G as unknown as BloomView;

/** Random but always-legal bot. Returns true when it made a move. */
const act = (c: TestClient): boolean => {
  const G = view(c);
  const me = c.playerID ?? '';
  const m = c.moves as unknown as BloomMoves;
  const s = G.stage;
  const mine = G.gardeners[me];
  if (!mine) return false;
  const total = totalOnMats(G);
  const layOne = () => m.place(pick(mine.hand) as Disc);
  if (mine.out && s.kind !== 'chooseFirst') return false;
  switch (s.kind) {
    case 'place':
      if (!s.pending.includes(me) || (me === s.first && s.pending.length > 1)) return false;
      layOne();
      return true;
    case 'turn':
      if (s.actor !== me) return false;
      if (mine.hand.length > 0 && rand(100) < 55) layOne();
      else m.bid(1 + rand(Math.min(total, mine.stack.length + 2)));
      return true;
    case 'bidding':
      if (s.actor !== me) return false;
      if (s.bid < total && rand(100) < 35) m.bid(s.bid + 1 + rand(total - s.bid)); else m.pass();
      return true;
    case 'flip': {
      if (s.challenger !== me) return false;
      const owner = pick(G.order.filter((id) => canFlip(G, me, id)));
      if (owner !== undefined) m.flip(owner);
      return owner !== undefined;
    }
    case 'discard':
      if (s.who !== me) return false;
      m.discard(pick(mine.hand) as Disc);
      return true;
    case 'chooseFirst':
      if (s.who !== me) return false;
      m.chooseFirst(pick(G.order.filter((id) => G.gardeners[id]?.out === false)) as string);
      return true;
    case 'over':
      return false;
  }
};

const checkInvariants = (G: BloomView, lives: Map<string, number>): void => {
  for (const [id, g] of Object.entries(G.gardeners)) {
    const n = g.handCount + g.stack.length;
    expect(n, `discs of ${id}`).toBeLessThanOrEqual(4);
    expect(n, `discs of ${id} never grow`).toBeLessThanOrEqual(lives.get(id) ?? 4);
    lives.set(id, n);
    expect(g.points).toBeLessThanOrEqual(2);
    if (g.out) expect(n).toBe(0);
  }
};

describe('bloom and thorn bot stress', () => {
  it.each([3, 4, 5, 6])('%i players: 60 random games finish cleanly', (players) => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const ends = { points: 0, lastStanding: 0 };
    let rounds = 0;
    for (let game = 0; game < 60; game += 1) {
      const multiplayer = Local();
      const matchID = `stress${players}-${game}`;
      const clients = Array.from({ length: players }, (_, i) =>
        Client({ game: BloomAndThorn, numPlayers: players, multiplayer, playerID: String(i), matchID }));
      clients.forEach((c) => c.start());
      running.push(...clients);
      const lives = new Map<string, number>();
      let steps = 0;
      while (clients[0]?.getState()?.ctx.gameover === undefined) {
        const moved = clients.some((c) => act(c));
        const G = view(clients[0] as TestClient);
        checkInvariants(G, lives);
        expect(moved, `stuck in stage ${JSON.stringify(G.stage)}`).toBe(true);
        steps += 1;
        expect(steps, 'game too long').toBeLessThan(5000);
      }
      const G = view(clients[0] as TestClient);
      const over = (clients[0] as TestClient).getState()?.ctx.gameover as BloomResult;
      const winner = over.winners[0] as string;
      const alive = G.order.filter((id) => G.gardeners[id]?.out === false);
      if ((G.gardeners[winner]?.points ?? 0) >= 2) ends.points += 1;
      else { ends.lastStanding += 1; expect(alive).toEqual([winner]); }
      rounds += G.log.filter((e) => e.kind === 'round').length;
      clients.forEach((c) => c.stop());
      running = [];
    }
    const invalid = errors.mock.calls.filter((a) => String(a[0]).includes('invalid move'));
    console.info(`[bloom ${players}p] 60 games, avg rounds ${(rounds / 60).toFixed(1)}, ends by points ${ends.points} / last standing ${ends.lastStanding}, invalid moves ${invalid.length}`);
    expect(invalid).toHaveLength(0);
  });
});
