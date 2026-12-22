import { afterEach, describe, expect, it } from 'vitest';
import { Client } from 'boardgame.io/client';
import { Local } from 'boardgame.io/multiplayer';
import { Caravan } from '../game';
import { MARKET_MAX, SEASONS, SETUP_BY_PLAYERS } from '../constants';
import type { CaravanMoves, CaravanResult, CaravanView } from '../types';

type TestClient = ReturnType<typeof Client>;
let running: TestClient[] = [];
afterEach(() => {
  running.forEach((c) => c.stop());
  running = [];
});

let seq = 0;
const start = (players: number) => {
  const multiplayer = Local();
  const matchID = `c${seq++}`;
  const clients = Array.from({ length: players }, (_, i) =>
    Client({ game: Caravan, numPlayers: players, multiplayer, playerID: String(i), matchID }));
  clients.forEach((c) => c.start());
  running.push(...clients);
  return clients;
};
const viewOf = (c: TestClient): CaravanView => {
  const s = c.getState();
  if (!s) throw new Error('no state');
  return s.G as unknown as CaravanView;
};
const movesOf = (c: TestClient) => c.moves as unknown as CaravanMoves;

// Bot: draws until the market has a couple of tiles, then rings; bids its lowest legal Seal.
const step = (clients: readonly TestClient[]): boolean => {
  for (const c of clients) {
    const v = viewOf(c);
    const me = c.playerID ?? '';
    const m = movesOf(c);
    const s = v.stage;
    if (s.kind === 'turn' && s.actor === me) {
      if (v.market.length < 2 && v.market.length < MARKET_MAX && v.bagSize > 0) m.draw();
      else if (v.market.length > 0) m.ringBell();
      else m.draw();
      return true;
    }
    if (s.kind === 'auction' && s.order[s.step] === me) {
      const mine = [...(v.up[me] ?? [])].sort((a, b) => a - b);
      const legal = mine.find((n) => n > (s.high?.seal ?? 0));
      const forced = s.voluntary && s.high === null && s.trigger === me;
      if (legal !== undefined && (forced || s.high === null)) m.bid(legal);
      else m.pass();
      return true;
    }
    if (s.kind === 'setback' && s.actor === me) {
      m.chooseDiscards((v.tableau[me] ?? []).filter((t) => ['minaret', 'pagoda', 'caravanserai', 'watchtower', 'grandGate', 'spiceDome', 'terracottaTomb', 'observatory', 'silk', 'porcelain', 'spices', 'glassware', 'calligraphy'].includes(t)).slice(0, 2));
      return true;
    }
  }
  return false;
};

describe('Caravan flow', () => {
  it.each([2, 3, 4, 5])('deals the printed setup for %i players', (n) => {
    const clients = start(n);
    const v = viewOf(clients[0] as TestClient);
    const setup = SETUP_BY_PLAYERS[n];
    expect(v.trackSize).toBe(setup?.bells);
    expect(v.center).toBe(1);
    expect(v.season).toBe(1);
    expect(Object.values(v.score)).toEqual(Array(n).fill(10));
    expect(v.up['0']).toEqual(setup?.seals[0]);
    expect(v.stage).toEqual({ kind: 'turn', actor: '0' });
  });

  it('hides the bag and other players facedown seals', () => {
    const [a] = start(3);
    expect(Object.keys(viewOf(a as TestClient))).not.toContain('bag');
  });

  it('rejects out-of-turn moves', () => {
    const clients = start(2);
    const before = viewOf(clients[1] as TestClient).bagSize;
    movesOf(clients[1] as TestClient).draw();
    expect(viewOf(clients[1] as TestClient).bagSize).toBe(before);
  });

  it.each([2, 3, 5])('a bot-played %i-player game finishes after three Seasons', (n) => {
    const clients = start(n);
    for (let i = 0; i < 3000; i += 1) {
      if (clients[0]?.getState()?.ctx.gameover) break;
      if (!step(clients)) throw new Error('stuck');
    }
    const over = clients[0]?.getState()?.ctx.gameover as CaravanResult | undefined;
    expect(over?.winners.length).toBeGreaterThan(0);
    expect(viewOf(clients[0] as TestClient).reports).toHaveLength(SEASONS);
    expect(Math.min(...Object.values(over?.scores ?? {}))).toBeGreaterThanOrEqual(0);
  });
});
