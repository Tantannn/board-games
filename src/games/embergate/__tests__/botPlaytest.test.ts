import { afterEach, describe, expect, it } from 'vitest';
import { Client } from 'boardgame.io/client';
import { Local } from 'boardgame.io/multiplayer';
import { Embergate } from '../game';
import { AMB_RANK, SUIT_ACTIONS, WIN_POWER, type ActionKind, type AmbId } from '../constants';
import { ADJ, SYSTEMS } from '../rules/mapData';
import { bldsAt, controller, rivalsAt } from '../rules/mapLogic';
import { taxable } from '../table/play/actionChoices';
import type { EmbergateMoves, EmbergateResult, EmbergateView } from '../types';

type TestClient = ReturnType<typeof Client>;
let running: TestClient[] = [];
afterEach(() => { running.forEach((c) => c.stop()); running = []; });

let seq = 0;
let rng = 12345;
const rand = (n: number): number => { rng = (rng * 1103515245 + 12345) % 2147483648; return Math.floor(rng / 65536) % n; };

const start = (players: number) => {
  const multiplayer = Local();
  const matchID = `bot${seq++}`;
  const clients = Array.from({ length: players }, (_, i) =>
    Client({ game: Embergate, numPlayers: players, multiplayer, playerID: String(i), matchID }));
  clients.forEach((c) => c.start());
  running.push(...clients);
  return clients;
};
const viewOf = (c: TestClient): EmbergateView => (c.getState()?.G as unknown as EmbergateView);
const logLen = (c: TestClient): number => viewOf(c).log.length;

type Attempt = [ActionKind, unknown];

/** Candidate actions for the current view, best first. */
const candidates = (v: EmbergateView, me: string): Attempt[] => {
  const out: Attempt[] = [];
  const p = v.p[me];
  if (!p) return out;
  for (const o of taxable(v, me)) out.push(['tax', { sys: o.sys, idx: o.idx }]);
  v.court.row.forEach((slot, i) => {
    if (!slot) return;
    const mine = slot.agents.filter((a) => a === me).length;
    if (mine > 0 && !['BC26', 'BC27', 'BC28', 'BC29', 'BC30'].includes(slot.card)) out.push(['secure', { card: i }]);
  });
  for (const s of SYSTEMS) {
    const mine = v.fleet[s.id]?.[me]?.fresh ?? 0;
    const foes = mine >= 2 ? rivalsAt(v, s.id, me) : [];
    if (foes[0]) out.push(['battle', { sys: s.id, defender: foes[0], dice: { skirmish: Math.min(mine, 3), assault: 0, raid: 0 } }]);
  }
  for (const s of SYSTEMS) if (bldsAt(v, s.id).some((b) => b.owner === me && b.kind === 'port')) out.push(['build', { kind: 'ship', sys: s.id }]);
  for (const s of SYSTEMS) {
    if (controller(v, s.id) === me && s.kind === 'planet' && bldsAt(v, s.id).length < s.slots) out.push(['build', { kind: rand(2) ? 'city' : 'port', sys: s.id }]);
  }
  for (const s of SYSTEMS) {
    const mine = v.fleet[s.id]?.[me]?.fresh ?? 0;
    if (mine < 2) continue;
    const to = (ADJ[s.id] ?? [])[rand((ADJ[s.id] ?? []).length)];
    if (to) out.push(['move', { from: s.id, to, fresh: mine - 1, dmg: 0 }]);
  }
  out.push(['influence', { card: rand(v.court.row.length) }]);
  for (const s of Object.keys(v.fleet)) if ((v.fleet[s]?.[me]?.dmg ?? 0) > 0) out.push(['repair', { targets: [{ kind: 'ship', sys: s }] }]);
  return out;
};

const takeTurn = (c: TestClient, me: string): void => {
  const m = c.moves as unknown as EmbergateMoves;
  for (let guard = 0; guard < 8; guard += 1) {
    const v = viewOf(c);
    if (!v.turn || v.turn.pips <= 0) break;
    const allowed = SUIT_ACTIONS[v.turn.suit] as readonly ActionKind[];
    const before = logLen(c);
    const list = candidates(v, me).filter(([k]) => allowed.includes(k));
    const done = list.some(([kind, params]) => { m.act(kind, params); return logLen(c) > before; });
    if (!done) break;
  }
  m.endTurn();
};

const step = (clients: readonly TestClient[]): boolean => {
  const v0 = viewOf(clients[0] as TestClient);
  if (v0.phase === 'over') return false;
  const me = v0.actor;
  const c = clients[Number(me)] as TestClient;
  const v = viewOf(c);
  const m = c.moves as unknown as EmbergateMoves;
  if (v.phase === 'act') { takeTurn(c, me); return true; }
  const r = v.round;
  if (!r) throw new Error('no round');
  if (r.leadSuit === null) {
    const i = rand(v.myHand.length);
    const card = v.myHand[i];
    const amb = (Object.keys(AMB_RANK) as AmbId[]).find((a) => AMB_RANK[a] === card?.rank);
    m.playCard(i, 'lead', amb && v.markers.length < 3 && rand(2) ? { declare: amb } : {});
    if (viewOf(c).round?.leadSuit === null) m.playCard(i, 'lead', {});
    return true;
  }
  const s = v.myHand.findIndex((x) => x.suit === r.leadSuit && x.rank > r.leadRank);
  if (s >= 0) m.playCard(s, 'surpass');
  else if (rand(2)) m.playCard(0, 'copy');
  else {
    const p = v.myHand.findIndex((x) => x.suit !== r.leadSuit);
    m.playCard(p >= 0 ? p : 0, p >= 0 ? 'pivot' : 'copy');
  }
  return true;
};

describe('bot playtest', () => {
  it('plays 24 games across 2-4 players and reports balance stats', () => {
    const stats: Record<string, number> = {};
    const bump = (k: string, n = 1) => { stats[k] = (stats[k] ?? 0) + n; };
    const rows: string[] = [];
    for (let g = 0; g < 24; g += 1) {
      const n = 2 + (g % 3);
      const clients = start(n);
      let guard = 0;
      while (step(clients) && guard < 4000) guard += 1;
      const c = clients[0] as TestClient;
      const v = viewOf(c);
      expect(v.phase, `game ${g} stalled`).toBe('over');
      const res = c.getState()?.ctx.gameover as EmbergateResult;
      const scores = Object.values(res.scores);
      rows.push(`${n}p ch${v.chapter} winners=${res.winners.join('&')} scores=${scores.join('/')}`);
      bump(`games${n}p`);
      bump('chapters', v.chapter);
      bump('byGoal', scores.some((s) => s >= WIN_POWER[n as 2 | 3 | 4]) ? 1 : 0);
      for (const e of v.log) bump(`log.${e.key}`);
    }
    console.log(`\n${rows.join('\n')}\n${JSON.stringify(stats, null, 1)}`);
    expect(stats['log.battle'] ?? 0).toBeGreaterThan(0);
    expect(stats['log.secure'] ?? 0).toBeGreaterThan(0);
    expect(stats['log.score'] ?? 0).toBeGreaterThan(0);
  });
});
