import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Client } from 'boardgame.io/client';
import { Local } from 'boardgame.io/multiplayer';
import { EXTRA_ROLES, TIDE_SIZE } from '../constants';
import { FalseLight } from '../game';
import type { LightMoves, LightView, NightAction, Power } from '../types';

type TestClient = ReturnType<typeof Client>;
let running: TestClient[] = [];
beforeEach(() => { vi.useFakeTimers({ toFake: ['Date'] }); });
afterEach(() => { running.forEach((c) => c.stop()); running = []; vi.useRealTimers(); vi.restoreAllMocks(); });

let seed = 20261225;
const rand = (n: number): number => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor(seed / 65536) % n; };
const view = (c: TestClient) => c.getState()?.G as unknown as LightView;
const movesOf = (c: TestClient) => c.moves as unknown as LightMoves;

const start = (players: number, matchID: string, setupData: unknown): TestClient[] => {
  const multiplayer = Local();
  const game = { ...FalseLight, setup: (ctx: Parameters<NonNullable<typeof FalseLight.setup>>[0]) => FalseLight.setup?.(ctx, setupData) };
  const clients = Array.from({ length: players }, (_, i) =>
    Client({ game: game as typeof FalseLight, numPlayers: players, multiplayer, playerID: String(i), matchID }));
  clients.forEach((c) => c.start());
  running.push(...clients);
  return clients;
};

const randomAction = (power: Power, others: readonly string[]): NightAction => {
  const at = rand(others.length);
  const player = others[at] as string;
  switch (power) {
    case 'copy': return { kind: 'copy', player };
    case 'steal': return { kind: 'steal', player };
    case 'fog': return { kind: 'fog', a: player, b: others[(at + 1) % others.length] as string };
    case 'drift': return { kind: 'drift', slot: rand(TIDE_SIZE) };
    case 'lonePeek': return { kind: 'lookTide', slots: [rand(TIDE_SIZE)] };
    case 'look': return rand(2) === 0 ? { kind: 'lookPlayer', player } : { kind: 'lookTide', slots: [0, 1 + rand(2)] };
  }
};

describe('false light full games', () => {
  it.each([3, 4, 5, 6, 7, 8, 9, 10])('%i players: 25 random games finish and no card is lost', (players) => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    for (let game = 0; game < 25; game += 1) {
      const clients = start(players, `light${players}-${game}`, { deck: game % 2 ? 'custom' : 'recommended', extras: EXTRA_ROLES });
      const first = clients[0] as TestClient;
      clients.forEach((c) => movesOf(c).setReady(true));
      for (let step = 0; view(first).stage.kind === 'night'; step += 1) {
        expect(step).toBeLessThan(10);
        // Twice: an Echo may act again right after copying. Some players sleep through their step.
        for (const c of [...clients, ...clients]) {
          const { stage, order } = view(c);
          if (stage.kind === 'night' && stage.power && rand(100) < 85) {
            movesOf(c).act(randomAction(stage.power, order.filter((id) => id !== c.playerID)));
          }
        }
        const { stage } = view(first);
        if (stage.kind === 'night') vi.setSystemTime(stage.endsAt);
        movesOf(first).timeUp();
      }
      expect(view(first).stage.kind).toBe('day');
      clients.forEach((c) => movesOf(c).setReady(true));
      clients.forEach((c, i) => movesOf(c).vote(String((i + 1 + rand(players - 1)) % players)));
      const G = view(first);
      expect(G.stage.kind).toBe('over');
      expect(first.getState()?.ctx.gameover).toBeDefined();
      expect([...Object.values(G.reveal?.cards ?? {}), ...(G.reveal?.tide ?? [])].sort()).toEqual([...G.deck].sort());
      clients.forEach((c) => c.stop());
      running = [];
    }
    expect(errors.mock.calls.map((a) => String(a[0]))).toEqual([]);
  });

  it('the server keeps the clock: early calls do nothing, a vote timeout ends the game', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const clients = start(3, 'light-clock', undefined);
    const first = clients[0] as TestClient;
    clients.forEach((c) => movesOf(c).setReady(true));
    const before = view(first).stage;
    movesOf(first).timeUp();
    expect(view(first).stage).toEqual(before);
    for (let i = 0; view(first).stage.kind !== 'over' && i < 20; i += 1) {
      const { stage } = view(first);
      if ('endsAt' in stage && stage.endsAt !== null) vi.setSystemTime(stage.endsAt);
      movesOf(first).timeUp();
    }
    expect(view(first).stage).toMatchObject({ kind: 'over', votes: {}, outcome: { drowned: [] } });
  });

  it('a player who never gets ready cannot block the night', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const [first] = start(3, 'light-peek', undefined) as [TestClient];
    movesOf(first).timeUp();
    expect(view(first).stage).toEqual({ kind: 'peek', ready: [], endsAt: null });
    movesOf(first).setReady(true);
    movesOf(first).timeUp();
    const { stage } = view(first);
    expect(stage.kind).toBe('peek');
    if (stage.kind === 'peek' && stage.endsAt !== null) vi.setSystemTime(stage.endsAt);
    movesOf(first).timeUp();
    expect(view(first).stage.kind).toBe('night');
  });

  it("other players' move logs do not show night choices or votes", () => {
    const clients = start(3, 'light-log', undefined);
    clients.forEach((c) => movesOf(c).setReady(true));
    const [first, second] = clients as [TestClient, TestClient];
    while (view(first).stage.kind !== 'vote') {
      const { stage } = view(first);
      if ('endsAt' in stage && stage.endsAt !== null) vi.setSystemTime(stage.endsAt);
      movesOf(first).timeUp();
    }
    movesOf(first).vote('1');
    const seen = (second.log ?? []).filter((e) => e.action.payload.type === 'vote');
    expect(seen).toHaveLength(1);
    expect(seen[0]?.action.payload.args).toBeNull();
    expect(view(second).stage).toMatchObject({ voted: ['0'], myVote: null });
  });
});
