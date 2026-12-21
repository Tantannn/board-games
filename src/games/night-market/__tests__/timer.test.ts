import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Game } from 'boardgame.io';
import { Client } from 'boardgame.io/client';
import { Local } from 'boardgame.io/multiplayer';
import { NightMarket } from '../game';
import type { TimerMode } from '../timer/timerLogic';
import type { NightMarketMoves, NightMarketState } from '../types';

const T0 = new Date('2026-12-21T12:00:00Z').getTime();
const SECONDS = { trade: 60, place: 30 };

// Local multiplayer has no setupData option: bake the timer into setup.
const withTimer = (mode: TimerMode): Game<NightMarketState> => ({
  ...NightMarket,
  setup: (ctx) => NightMarket.setup?.(ctx, { timer: { mode, seconds: SECONDS } }) as NightMarketState,
});

let stops: (() => void)[] = [];
let seq = 0;
const start = (mode: TimerMode) => {
  const multiplayer = Local();
  const matchID = `timer-${seq++}`;
  // ONE game object: Local keys its in-memory server by the game object, so a copy per player = separate matches.
  const game = withTimer(mode);
  const clients = ['0', '1'].map((playerID) =>
    Client({ game, numPlayers: 2, multiplayer, playerID, matchID }));
  clients.forEach((c) => c.start());
  stops = clients.map((c) => () => c.stop());
  const state = () => clients[0]?.getState()?.G as NightMarketState;
  const moves = (i: number) => clients[i]?.moves as unknown as NightMarketMoves;
  return { state, moves };
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(T0);
});
afterEach(() => {
  stops.forEach((s) => s());
  vi.useRealTimers();
});

describe('phase timer', () => {
  it('has no deadline when off', () => {
    const { state } = start('off');
    expect(state().phaseEndsAt).toBeNull();
  });

  it('auto-advance: rejects time-up before the deadline, accepts it after', () => {
    const { state, moves } = start('advance');
    expect(state().phaseEndsAt).toBe(T0 + 60_000);

    vi.setSystemTime(T0 + 30_000);
    moves(0).timeUp();
    expect(state().stage).toBe('trade');

    vi.setSystemTime(T0 + 60_000);
    moves(1).timeUp();
    expect(state().stage).toBe('place');
    expect(state().phaseEndsAt).toBe(T0 + 60_000 + 30_000);
  });

  it('auto-advance from place scores the night and starts the next trade clock', () => {
    const { state, moves } = start('advance');
    vi.setSystemTime(T0 + 60_000);
    moves(0).timeUp();
    vi.setSystemTime(T0 + 90_000);
    moves(0).timeUp();
    expect(state().night).toBe(2);
    expect(state().stage).toBe('trade');
    expect(state().phaseEndsAt).toBe(T0 + 90_000 + 60_000);
  });

  it('overtime: never auto-advances; phase waits for everyone', () => {
    const { state, moves } = start('overtime');
    vi.setSystemTime(T0 + 10 * 60_000);
    moves(0).timeUp();
    expect(state().stage).toBe('trade');
    moves(0).setReady(true);
    moves(1).setReady(true);
    expect(state().stage).toBe('place');
  });
});
