import { afterEach, describe, expect, it } from 'vitest';
import { Client } from 'boardgame.io/client';
import { Local } from 'boardgame.io/multiplayer';
import { CARDS } from '../rules/cards';
import { countCard } from '../flow/turnFlow';
import { Reliquary } from '../game';
import { emptyRow } from '../rules/valuationLogic';
import type { ReliquaryMoves, ReliquaryResult, ReliquaryState, ReliquaryView } from '../types';

type TestClient = ReturnType<typeof Client>;
let running: TestClient[] = [];
afterEach(() => {
  running.forEach((c) => c.stop());
  running = [];
});

let seq = 0;
const start = (players: number) => {
  const multiplayer = Local();
  const matchID = `rq${seq++}`;
  const clients = Array.from({ length: players }, (_, i) =>
    Client({ game: Reliquary, numPlayers: players, multiplayer, playerID: String(i), matchID }));
  clients.forEach((c) => c.start());
  running.push(...clients);
  return clients;
};
const viewOf = (c: TestClient): ReliquaryView => {
  const s = c.getState();
  if (!s) throw new Error('no state');
  return s.G as unknown as ReliquaryView;
};

// Bot: plays its first card, pairs when it can, bids 1 to open, otherwise passes.
const step = (clients: readonly TestClient[]): boolean => {
  const { stage } = viewOf(clients[0] as TestClient);
  if (stage.kind === 'over') return false;
  const seatOf = (id: string) => clients[Number(id)] as TestClient;
  const movesOf = (id: string) => seatOf(id).moves as unknown as ReliquaryMoves;
  switch (stage.kind) {
    case 'play': movesOf(stage.actor).play(0); break;
    case 'pairing': {
      const id = stage.queue[0] ?? '';
      const want = CARDS[stage.card]?.workshop;
      const i = viewOf(seatOf(id)).myHand.findIndex((c) => CARDS[c]?.workshop === want && CARDS[c]?.auction !== 'paired');
      movesOf(id).pair(i >= 0 ? i : null);
      break;
    }
    case 'open': {
      const id = clients.map((c) => c.playerID ?? '').find((p) => p !== stage.high?.player && !stage.passed.includes(p)) ?? '';
      if (stage.high === null && (viewOf(seatOf(id)).cash[id] ?? 0) > 0) movesOf(id).bid(1);
      else movesOf(id).pass();
      break;
    }
    case 'single': {
      const id = stage.queue[0] ?? '';
      if (stage.high === null && (viewOf(seatOf(id)).cash[id] ?? 0) > 0) movesOf(id).bid(1);
      else movesOf(id).pass();
      break;
    }
    case 'sealed': movesOf(stage.waiting[0] ?? '').bid(0); break;
    case 'price': movesOf(stage.seller).setPrice(0); break;
    case 'offer': movesOf(stage.queue[0] ?? '').pass(); break;
  }
  return true;
};

describe('Reliquary flow', () => {
  it.each([[3, 10], [4, 9], [5, 8]])('deals %i players %i cards and hides the rest', (players, size) => {
    const v = viewOf(start(players)[0] as TestClient);
    expect(v.myHand).toHaveLength(size);
    expect(v.cash['0']).toBe(100);
    expect(v.cash['1']).toBeNull();
    expect(v).not.toHaveProperty('deck');
  });

  it.each([3, 4, 5])('a bot-played %i-player game finishes four Conclaves', (players) => {
    const clients = start(players);
    let moves = 0;
    while (moves < 2000 && step(clients)) moves += 1;
    const over = clients[0]?.getState()?.ctx.gameover as ReliquaryResult | undefined;
    expect(over?.winners.length).toBeGreaterThan(0);
    expect(viewOf(clients[0] as TestClient).board).toHaveLength(4);
  });

  it('ends the Conclave on the 5th card without auctioning it, and pays for bought Artifacts', () => {
    const G: ReliquaryState = {
      conclave: 4, deck: [], hands: { '0': [], '1': [], '2': [] }, cash: { '0': 0, '1': 0, '2': 0 },
      won: { '0': [], '1': [0], '2': [] }, played: { ...emptyRow(), obsidian: 4 }, board: [],
      sealedBids: {}, stage: { kind: 'play', actor: '0' }, log: [],
    };
    expect(countCard(G, ['0', '1', '2'], '0', 1)).toBe(true);
    expect(G.cash).toEqual({ '0': 0, '1': 30, '2': 0 });
    expect(G.stage.kind).toBe('over');
  });
});
