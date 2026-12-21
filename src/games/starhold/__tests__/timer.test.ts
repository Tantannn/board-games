import { afterEach, describe, expect, it, vi } from 'vitest';
import { Client } from 'boardgame.io/client';
import { Local } from 'boardgame.io/multiplayer';
import { Starhold } from '../game';
import { clampStepSec, DEFAULT_TIMER, formatClock, parseTimer, stepDeadline } from '../timer/timerLogic';
import type { StarholdMoves, StarholdView } from '../types';

describe('timer logic', () => {
  it('parses room options and rejects junk', () => {
    expect(parseTimer(undefined)).toEqual(DEFAULT_TIMER);
    expect(parseTimer({ timer: { mode: 'bogus' } })).toEqual(DEFAULT_TIMER);
    expect(parseTimer({ timer: { mode: 'advance', seconds: { draft: 1, turn: 99999 } } }))
      .toEqual({ mode: 'advance', seconds: { draft: 15, turn: 900 } });
    expect(clampStepSec('x', 42)).toBe(42);
  });

  it('has no deadline when off, and formats overtime', () => {
    expect(stepDeadline(DEFAULT_TIMER, 'turn', 1000)).toBeNull();
    expect(stepDeadline({ mode: 'advance', seconds: { draft: 30, turn: 90 } }, 'turn', 1000)).toBe(91_000);
    expect(formatClock(65_000)).toBe('1:05');
    expect(formatClock(-3000)).toBe('-0:03');
  });
});

type TestClient = ReturnType<typeof Client>;
let running: TestClient[] = [];
afterEach(() => {
  vi.useRealTimers();
  running.forEach((c) => c.stop());
  running = [];
});

describe('timeUp move', () => {
  const setup = (mode: 'advance' | 'off') => {
    const multiplayer = Local();
    const clients = ['0', '1', '2', '3'].map((playerID) => Client({
      game: Starhold, numPlayers: 4, multiplayer, playerID, matchID: `t-${mode}`,
      // setupData reaches the game only through the match creator; Local() takes it from the client.
    }));
    clients.forEach((c) => c.start());
    running.push(...clients);
    return clients;
  };
  const view = (c: TestClient) => c.getState()?.G as unknown as StarholdView;

  it('is rejected while the clock is off', () => {
    const clients = setup('off');
    const c = clients[0] as TestClient;
    (c.moves as unknown as StarholdMoves).timeUp();
    const stage = view(c).stage;
    expect(stage.kind === 'draft' && stage.step).toBe(0);
  });
});
