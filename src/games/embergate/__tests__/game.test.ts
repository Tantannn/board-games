import { afterEach, describe, expect, it } from 'vitest';
import { Client } from 'boardgame.io/client';
import { Local } from 'boardgame.io/multiplayer';
import { Embergate } from '../game';
import { AMB_RANK, type AmbId } from '../constants';
import type { EmbergateMoves, EmbergateResult, EmbergateView } from '../types';

type TestClient = ReturnType<typeof Client>;
let running: TestClient[] = [];
afterEach(() => { running.forEach((c) => c.stop()); running = []; });

let seq = 0;
const start = (players: number) => {
  const multiplayer = Local();
  const matchID = `eg${seq++}`;
  const clients = Array.from({ length: players }, (_, i) =>
    Client({ game: Embergate, numPlayers: players, multiplayer, playerID: String(i), matchID }));
  clients.forEach((c) => c.start());
  running.push(...clients);
  return clients;
};
const viewOf = (c: TestClient): EmbergateView => {
  const s = c.getState();
  if (!s) throw new Error('no state');
  return s.G as unknown as EmbergateView;
};
const movesOf = (c: TestClient) => c.moves as unknown as EmbergateMoves;

/** Plays the lowest legal card, declares when it can, then ends the turn after trying a few actions. */
const step = (clients: readonly TestClient[]): boolean => {
  const v0 = viewOf(clients[0] as TestClient);
  if (v0.phase === 'over') return false;
  const c = clients[Number(v0.actor)] as TestClient;
  const v = viewOf(c);
  const m = movesOf(c);
  if (v.phase === 'play') {
    const r = v.round;
    if (!r) throw new Error('no round');
    if (r.leadSuit === null) {
      const i = v.myHand.findIndex((x) => x.rank >= 2 && x.rank <= 6);
      const card = v.myHand[Math.max(i, 0)];
      const amb = (Object.keys(AMB_RANK) as AmbId[]).find((a) => AMB_RANK[a] === card?.rank);
      const lead = Math.max(i, 0);
      m.playCard(lead, 'lead', amb && v.markers.length < 3 ? { declare: amb } : {});
      // A leader may forbid declaring (Generous with no guild card): lead without it.
      if (viewOf(c).round?.leadSuit === null) m.playCard(lead, 'lead', {});
    } else {
      const i = v.myHand.findIndex((x) => x.suit === r.leadSuit && x.rank > r.leadRank);
      if (i >= 0) m.playCard(i, 'surpass'); else m.playCard(0, 'copy');
    }
    return true;
  }
  const t = ['tax', 'build', 'move', 'battle', 'influence', 'repair', 'secure'] as const;
  for (const kind of t) m.act(kind, { sys: 'c0p0', idx: 0, kind: 'ship', card: 0, from: 'c0p0', to: 'c0g', fresh: 1, dmg: 0 });
  m.endTurn();
  return true;
};

describe('Embergate flow', () => {
  it.each([2, 3, 4])('plays %i players to the end without a stall', (n) => {
    const clients = start(n);
    let guard = 0;
    while (step(clients) && guard < 2000) guard += 1;
    const v = viewOf(clients[0] as TestClient);
    expect(v.phase).toBe('over');
    const over = (clients[0] as TestClient).getState()?.ctx.gameover as EmbergateResult | undefined;
    expect(over?.winners.length).toBeGreaterThan(0);
  });

  it('hides other hands and keeps hand sizes honest', () => {
    const clients = start(3);
    const v = viewOf(clients[1] as TestClient);
    expect(v.myHand).toHaveLength(6);
    expect(Object.values(v.handSizes)).toEqual([6, 6, 6]);
    expect(JSON.stringify(v)).not.toContain('"hands"');
  });

  it('rejects an illegal play from the wrong seat', () => {
    const clients = start(2);
    const v = viewOf(clients[0] as TestClient);
    const wrong = clients[Number(v.actor) === 0 ? 1 : 0] as TestClient;
    movesOf(wrong).playCard(0, 'lead');
    expect(viewOf(wrong).round?.played).toHaveLength(0);
  });
});
