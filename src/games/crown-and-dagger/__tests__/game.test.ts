import { afterEach, describe, expect, it } from 'vitest';
import { Client } from 'boardgame.io/client';
import { Local } from 'boardgame.io/multiplayer';
import { CrownAndDagger } from '../game';
import { ACTION_IDS, ACTIONS, type ActionId } from '../constants';
import { legalDeclare, othersAlive } from '../rules/ruleLogic';
import type { CrownMoves, CrownView } from '../types';

type TestClient = ReturnType<typeof Client>;
let running: TestClient[] = [];
afterEach(() => { running.forEach((c) => c.stop()); running = []; });

const view = (c: TestClient) => c.getState()?.G as unknown as CrownView;

// Bot: random legal answer; challenges often so the whole tree gets exercised.
const act = (c: TestClient, i: number): boolean => {
  const G = view(c);
  const me = c.playerID ?? '';
  const m = c.moves as unknown as CrownMoves;
  const s = G.stage;
  const dice = (i * 7 + G.log.length) % 5;
  if (s.kind === 'declare' && s.actor === me) {
    const options = ACTION_IDS.flatMap((a): { a: ActionId; x?: string }[] => (ACTIONS[a].needsTarget
      ? othersAlive(G, me).filter((x) => legalDeclare(G, me, a, x)).map((x) => ({ a, x }))
      : legalDeclare(G, me, a, null) ? [{ a }] : []));
    const pick = options[(G.log.length + i) % options.length];
    if (pick) m.declare(pick.a, pick.x);
    return true;
  }
  if ((s.kind === 'challengeAction' || s.kind === 'challengeBlock') && s.pending.includes(me)) {
    if (dice === 0) m.challenge(); else m.pass();
    return true;
  }
  if (s.kind === 'block' && s.pending.includes(me)) {
    const role = ACTIONS[s.action].blockedBy[0];
    if (dice < 2 && role) m.block(role); else m.pass();
    return true;
  }
  if (s.kind === 'lose' && s.who === me) {
    m.lose(G.nobles[me]?.cards.findIndex((x) => !x.revealed) ?? 0);
    return true;
  }
  if (s.kind === 'exchange' && s.actor === me) {
    const n = G.nobles[me]?.cards.filter((x) => !x.revealed).length ?? 0;
    m.exchange(Array.from({ length: n }, (_, k) => k));
    return true;
  }
  return false;
};

describe('crown and dagger flow', () => {
  it.each([2, 3, 5, 6])('%i bots play to a single winner and never see hidden cards', (players) => {
    const multiplayer = Local();
    const clients = Array.from({ length: players }, (_, i) =>
      Client({ game: CrownAndDagger, numPlayers: players, multiplayer, playerID: String(i), matchID: `m${players}` }));
    clients.forEach((c) => c.start());
    running.push(...clients);
    for (let guard = 0; guard < 4000 && clients[0]?.getState()?.ctx.gameover === undefined; guard += 1) {
      clients.forEach((c, i) => act(c, i));
    }
    const over = clients[0]?.getState()?.ctx.gameover as { winners: string[] } | undefined;
    expect(over?.winners).toHaveLength(1);
    const first = clients[0] as TestClient;
    const G = view(first);
    for (const [id, n] of Object.entries(G.nobles)) {
      if (id !== '0') expect(n.cards.every((c) => c.revealed || c.role === null)).toBe(true);
    }
  });
});
