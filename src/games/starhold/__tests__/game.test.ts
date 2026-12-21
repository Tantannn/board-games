import { afterEach, describe, expect, it, vi } from 'vitest';
import { Client } from 'boardgame.io/client';
import { Local } from 'boardgame.io/multiplayer';
import { Starhold, type StarholdResult } from '../game';
import { SECTOR_BY_ID, type SectorId } from '../constants';
import type { StarholdMoves, StarholdView } from '../types';

type TestClient = ReturnType<typeof Client>;
let running: TestClient[] = [];
afterEach(() => {
  running.forEach((c) => c.stop());
  running = [];
});

let matchSeq = 0;
// Local multiplayer has no setupData option: bake the room options into setup.
const gameWith = (setupData: unknown): typeof Starhold => ({
  ...Starhold,
  setup: (ctx, _unused) => (Starhold.setup as NonNullable<typeof Starhold.setup>)(ctx, setupData),
});

const start = (players: number, setupData?: unknown) => {
  const multiplayer = Local();
  const game = gameWith(setupData);
  const matchID = `s${matchSeq++}`;
  const clients = Array.from({ length: players }, (_, i) =>
    Client({ game, numPlayers: players, multiplayer, playerID: String(i), matchID }));
  clients.forEach((c) => c.start());
  running.push(...clients);
  return clients;
};

const viewOf = (c: TestClient): StarholdView => {
  const state = c.getState();
  if (!state) throw new Error('no state');
  return state.G as unknown as StarholdView;
};
const movesOf = (c: TestClient) => c.moves as unknown as StarholdMoves;

// Greedy bot: takes the first role offered, gathers credits, builds the priciest card it can afford.
const playOneStep = (clients: readonly TestClient[]): boolean => {
  for (const c of clients) {
    const v = viewOf(c);
    const me = c.playerID ?? '';
    const m = movesOf(c);
    if (v.stage.kind === 'draft' && v.stage.pool.length > 0) {
      const burn = v.stage.steps[v.stage.step]?.kind === 'burn';
      if (burn) m.burnRole(v.stage.pool[0] as never);
      else m.pickRole(v.stage.pool[0] as never);
      return true;
    }
    if (v.stage.kind === 'theater' && v.stage.queue[0] === me) {
      m.theaterSwap(null, null, 0);
      return true;
    }
    if (v.stage.kind !== 'turn' || v.stage.actor !== me) continue;
    const { turn } = v.stage;
    if (turn.pending.length > 0) {
      m.keepCard(0);
    } else if (!turn.gathered) {
      if (v.stage.call === 17) m.scout('credits');
      else m.gather(v.hand.length < 3 ? 'cards' : 'credits');
    } else {
      const credits = v.players[me]?.credits ?? 0;
      const station = v.players[me]?.station ?? [];
      const options = v.hand
        .map((card, i) => ({ card, i, cost: SECTOR_BY_ID[card as SectorId].cost }))
        .filter((o) => o.card !== 'encryptedCache' && !(o.card === 'megastructure' && station.length >= 5) && !station.includes(o.card) && o.cost <= credits)
        .sort((a, b) => b.cost - a.cost);
      const pick = options[0];
      if (pick && turn.built < turn.buildLimit && v.stage.call !== 17) m.build(pick.i, { kind: 'pay', cards: [] });
      else m.endTurn();
    }
    return true;
  }
  return false;
};

describe('starhold flow', () => {
  it('deals 4 cards, 2 credits and a draft to each player', () => {
    const clients = start(4);
    const v = viewOf(clients[0] as TestClient);
    expect(v.hand).toHaveLength(4);
    expect(v.players['0']?.credits).toBe(2);
    expect(v.stage.kind).toBe('draft');
  });

  it('hides other hands, roles and the deck from a client', () => {
    const clients = start(4);
    const v = viewOf(clients[1] as TestClient);
    expect(v.hand).toHaveLength(4);
    expect(v.handSizes['0']).toBe(4);
    expect(v).not.toHaveProperty('deck');
    expect(v).not.toHaveProperty('hands');
    expect(v).not.toHaveProperty('picks');
  });

  it('rejects a pick from the wrong player', () => {
    const clients = start(4);
    const v = viewOf(clients[0] as TestClient);
    if (v.stage.kind !== 'draft') throw new Error('expected draft');
    const picker = v.stage.steps[v.stage.step]?.player;
    const other = clients.find((c) => c.playerID !== picker) as TestClient;
    movesOf(other).pickRole(1);
    const after = viewOf(other);
    expect(after.stage.kind === 'draft' && after.stage.step).toBe(0);
  });

  it.each([
    ['standard', 4], ['expansion', 4], ['expansion', 8], ['mix', 3], ['mix', 7],
  ])('bots finish a %s role deck game with %i players', (mode, players) => {
    const clients = start(players, { roles: { mode } });
    const deck = (viewOf(clients[0] as TestClient)).roleDeck;
    expect(deck).toHaveLength(mode === 'standard' ? 8 : 9);
    let guard = 0;
    while (!(clients[0] as TestClient).getState()?.ctx.gameover && guard++ < 6000) {
      if (!playOneStep(clients)) break;
    }
    expect((clients[0] as TestClient).getState()?.ctx.gameover).toBeDefined();
  });

  it('auto timer: time up makes the picker take a role', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));
    const clients = start(4, { timer: { mode: 'advance', seconds: { draft: 30, turn: 90 } } });
    const c = clients[0] as TestClient;
    movesOf(c).timeUp();
    const early = viewOf(c).stage;
    expect(early.kind === 'draft' && early.step).toBe(0);
    vi.setSystemTime(new Date('2026-01-01T00:01:00Z'));
    movesOf(c).timeUp();
    const after = viewOf(c).stage;
    expect(after.kind === 'draft' && after.step).toBe(1);
    vi.useRealTimers();
  });

  it.each([2, 3, 4, 7, 8])('bots play a full game with %i players to a result', (players) => {
    const clients = start(players);
    let guard = 0;
    while (!(clients[0] as TestClient).getState()?.ctx.gameover && guard++ < 6000) {
      if (!playOneStep(clients)) break;
    }
    const over = (clients[0] as TestClient).getState()?.ctx.gameover as StarholdResult | undefined;
    expect(over).toBeDefined();
    expect(over?.winners.length).toBeGreaterThan(0);
    expect(Object.keys(over?.scores ?? {})).toHaveLength(players);
  });
});
