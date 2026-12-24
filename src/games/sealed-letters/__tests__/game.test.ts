import { afterEach, describe, expect, it } from 'vitest';
import { Client } from 'boardgame.io/client';
import { Local } from 'boardgame.io/multiplayer';
import { SealedLetters } from '../game';
import { countessForced, targetable, validChoice } from '../rules/effects';
import type { CardId } from '../constants';
import type { SealedMoves, SealedState, SealedView } from '../types';

type TestClient = ReturnType<typeof Client>;
let running: TestClient[] = [];
afterEach(() => { running.forEach((c) => c.stop()); running = []; });

const view = (c: TestClient) => c.getState()?.G as unknown as SealedView;

// Bot: plays the first legal card with the first legal target/guess.
const act = (c: TestClient): boolean => {
  const G = view(c);
  const me = c.playerID ?? '';
  const m = c.moves as unknown as SealedMoves;
  const s = G.stage;
  if (s.kind === 'roundOver') { m.nextRound(); return true; }
  if (s.kind === 'chancellor' && s.actor === me) {
    const rest = G.myHand.map((_, i) => i).slice(1);
    m.chancellor(0, rest);
    return true;
  }
  if (s.kind !== 'turn' || s.actor !== me) return false;
  const forced = countessForced(G.myHand);
  const world = { ...G, seats: G.seats } as unknown as SealedState;
  for (let i = 0; i < G.myHand.length; i += 1) {
    const card = G.myHand[i] as CardId;
    if (forced && card !== 'countess') continue;
    for (const target of [undefined, ...targetable(G, me), me]) {
      for (const guess of [undefined, 'priest']) {
        if (validChoice(world as never, me, card, target, guess) !== null) {
          m.play(i, target, guess as CardId | undefined);
          return true;
        }
      }
    }
  }
  return false;
};

describe('sealed letters flow', () => {
  it.each([2, 3, 4, 6])('%i bots play to a winner and never see hidden cards', (players) => {
    const multiplayer = Local();
    const clients = Array.from({ length: players }, (_, i) =>
      Client({ game: SealedLetters, numPlayers: players, multiplayer, playerID: String(i), matchID: `s${players}` }));
    clients.forEach((c) => c.start());
    running.push(...clients);
    for (let guard = 0; guard < 6000 && clients[0]?.getState()?.ctx.gameover === undefined; guard += 1) clients.forEach(act);
    const over = clients[0]?.getState()?.ctx.gameover as { winners: string[] } | undefined;
    expect(over?.winners.length).toBeGreaterThan(0);
    const G = view(clients[0] as TestClient);
    expect(JSON.stringify(G)).not.toContain('"setAside"');
    for (const [id, seat] of Object.entries(G.seats)) expect(seat.handSize, id).toBeLessThanOrEqual(1);
  });
});
