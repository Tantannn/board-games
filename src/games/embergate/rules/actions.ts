import type { RandomAPI } from 'boardgame.io/dist/types/src/plugins/random/random';
import { DIE_KINDS, DICE_PER_KIND, type ActionKind, type Res } from '../constants';
import type { DiceCounts, EmbergateState } from '../types';
import type { Loot } from './battleLogic';
import { resolveBattle } from './battleLogic';
import { gainToken, isRecord, placeAgent, say, spendToken } from './helpers';
import { SYS_BY_ID } from './mapData';
import {
  addShips, bldsAt, clusterRes, controller, hasLoyal, isLive, neighbors, rivalsAt, stackOf,
} from './mapLogic';
import { hasPerk } from './perks';
import { secureCard } from './courtLogic';

export interface ActCtx { G: EmbergateState; pid: string; random: RandomAPI }
type Handler = (c: ActCtx, params: Record<string, unknown>) => boolean;

export const str = (x: unknown): string | null => (typeof x === 'string' ? x : null);
export const int = (x: unknown, min = 0, max = 99): number | null =>
  typeof x === 'number' && Number.isInteger(x) && x >= min && x <= max ? x : null;

const COPY_TAX_PERKS = [['mysticTax', 'mind'], ['drinkerTax', 'ember']] as const;

const tax: Handler = ({ G, pid }, { sys, idx, res }) => {
  const s = str(sys);
  const i = int(idx);
  const turn = G.turn;
  const b = s === null || i === null ? undefined : bldsAt(G, s)[i];
  const def = s === null ? null : SYS_BY_ID[s];
  if (!s || !turn || !b || b.kind !== 'city' || !def) return false;
  // A gate city yields any resource of its cluster.
  const take: Res | undefined = def.kind === 'gate' ? clusterRes(def.cluster).find((r) => r === res) : (def.res ?? undefined);
  if (take === undefined) return false;
  if (b.owner === pid && hasPerk(G, pid, 'callow') && controller(G, s) !== pid) return false;
  const key = `${s}:${i}`;
  if (turn.taxed.includes(key)) return false;
  if (b.owner !== pid && controller(G, s) !== pid) return false;
  if (b.owner !== pid) {
    const victim = G.p[b.owner];
    if (!victim || victim.agents <= 0) return false;
    victim.agents -= 1;
    G.p[pid]?.captives.push(b.owner);
  }
  turn.taxed.push(key);
  const got = gainToken(G, pid, take) ? 1 : 0;
  const copied = turn.mode === 'copy' || turn.mode === 'pivot';
  const bonusRes = COPY_TAX_PERKS.find(([perk]) => hasPerk(G, pid, perk))?.[1] ?? null;
  const lead = copied && bonusRes !== null && gainToken(G, pid, bonusRes) ? 1 : 0;
  say(G, 'tax', pid, { sys: s, res: take, n: got + lead, rival: b.owner === pid ? 0 : 1 });
  return true;
};

const placeBuilding = (G: EmbergateState, pid: string, sys: string, kind: 'city' | 'port'): boolean => {
  const def = SYS_BY_ID[sys];
  const p = G.p[pid];
  if (!def || !p || !isLive(G, sys) || !hasLoyal(G, sys, pid)) return false;
  if ((kind === 'city' ? p.cities : p.ports) <= 0) return false;
  const gate = def.kind === 'gate';
  if (gate && !hasPerk(G, pid, kind === 'city' ? 'gateStations' : 'gatePorts')) return false;
  const used = bldsAt(G, sys).length;
  const full = used >= (gate ? 1 : def.slots);
  // Cloud Cities: one extra city per planet, for 1 resource of the planet's type.
  const cloud = full && !gate && used === def.slots && kind === 'city' && hasPerk(G, pid, 'cloudCities') && def.res !== null;
  if (full && !cloud) return false;
  if (cloud && !spendToken(G, pid, def.res as Res)) return false;
  p[kind === 'city' ? 'cities' : 'ports'] -= 1;
  (G.blds[sys] ??= []).push({ owner: pid, kind, dmg: rivalsAt(G, sys, pid).length > 0 });
  return true;
};

/** 1 ship at a Loyal starport; each starport builds 1 ship per turn. */
const buildShip = (G: EmbergateState, pid: string, sys: string): boolean => {
  const p = G.p[pid];
  const turn = G.turn;
  if (!p || !turn || p.ships <= 0 || turn.built.includes(sys) || !isLive(G, sys)) return false;
  if (!bldsAt(G, sys).some((b) => b.owner === pid && b.kind === 'port')) return false;
  p.ships -= 1;
  turn.built.push(sys);
  addShips(G, sys, pid, 1, rivalsAt(G, sys, pid).length > 0 && !hasPerk(G, pid, 'harbors'));
  return true;
};

const build: Handler = ({ G, pid }, { kind, sys }) => {
  const s = str(sys);
  if (s === null) return false;
  if (kind === 'city' || kind === 'port') {
    if (!placeBuilding(G, pid, s, kind)) return false;
    say(G, 'build', pid, { sys: s, what: kind });
    return true;
  }
  if (kind !== 'ship' || !buildShip(G, pid, s)) return false;
  say(G, 'build', pid, { sys: s, what: 'ship', n: 1 });
  return true;
};

const repair: Handler = ({ G, pid }, { targets }) => {
  if (!Array.isArray(targets) || targets.length !== 1) return false;
  for (const t of targets as unknown[]) {
    if (!isRecord(t)) return false;
    const sys = str(t.sys);
    if (sys === null) return false;
    if (t.kind === 'ship') {
      const s = stackOf(G, sys, pid);
      if (s.dmg <= 0) return false;
      const real = G.fleet[sys]?.[pid];
      if (!real) return false;
      real.dmg -= 1;
      real.fresh += 1;
    } else {
      const i = int(t.idx);
      const b = i === null ? undefined : bldsAt(G, sys)[i];
      if (!b || b.owner !== pid || !b.dmg) return false;
      b.dmg = false;
    }
  }
  say(G, 'repair', pid, { n: 1 });
  return true;
};

/** Catapult: from a Loyal starport ships keep moving until they enter a planet or a gate someone else controls. */
const catapult = (G: EmbergateState, pid: string, from: string, first: Set<string>): Set<string> => {
  const out = new Set(first);
  const open = (id: string): boolean => {
    const owner = controller(G, id);
    return SYS_BY_ID[id]?.kind === 'gate' && (owner === null || owner === pid);
  };
  let frontier = [...first];
  while (frontier.length > 0) {
    const next = frontier.filter(open).flatMap((id) => neighbors(G, id)).filter((n) => n !== from && !out.has(n) && isLive(G, n));
    for (const n of next) out.add(n);
    frontier = [...new Set(next)];
  }
  return out;
};

/** Systems a stack may reach: 1 step, Catapult from a Loyal starport, and 1 more step with Sprinter Drives. */
const reachable = (G: EmbergateState, pid: string, from: string, allFresh: boolean): Set<string> => {
  const first = new Set<string>(neighbors(G, from));
  const port = bldsAt(G, from).some((b) => b.owner === pid && b.kind === 'port' && !b.dmg);
  const out = port ? catapult(G, pid, from, first) : first;
  if (!(hasPerk(G, pid, 'sprinter') && allFresh)) return out;
  const more = [...out].flatMap((id) => neighbors(G, id)).filter((n) => n !== from);
  return new Set([...out, ...more]);
};

/** Gate Ports: Rivals moving into a gate you control with a fresh starport lose an agent to you. */
const gateToll = (G: EmbergateState, mover: string, gate: string): void => {
  if (SYS_BY_ID[gate]?.kind !== 'gate') return;
  const keeper = controller(G, gate);
  const m = G.p[mover];
  const k = keeper === null ? undefined : G.p[keeper];
  if (!keeper || keeper === mover || !k || !m || m.agents <= 0 || !hasPerk(G, keeper, 'gatePorts')) return;
  if (!bldsAt(G, gate).some((b) => b.owner === keeper && b.kind === 'port' && !b.dmg)) return;
  m.agents -= 1;
  k.captives.push(mover);
  say(G, 'ability', keeper, { id: 'gatePorts' });
};

const move: Handler = ({ G, pid }, { from, to, fresh, dmg }) => {
  const a = str(from);
  const b = str(to);
  const f = int(fresh);
  const d = int(dmg);
  if (!a || !b || f === null || d === null || f + d === 0 || a === b) return false;
  if (f + d > 2 && hasPerk(G, pid, 'moveTwo')) return false;
  const src = G.fleet[a]?.[pid];
  if (!src || src.fresh < f || src.dmg < d || !isLive(G, b)) return false;
  if (!reachable(G, pid, a, d === 0).has(b)) return false;
  src.fresh -= f;
  src.dmg -= d;
  addShips(G, b, pid, f, false);
  addShips(G, b, pid, d, true);
  say(G, 'move', pid, { from: a, to: b, n: f + d });
  gateToll(G, pid, b);
  return true;
};

const parseDice = (raw: unknown): DiceCounts | null => {
  if (!isRecord(raw)) return null;
  const out = { skirmish: 0, assault: 0, raid: 0 };
  for (const kind of DIE_KINDS) {
    const n = int(raw[kind], 0, DICE_PER_KIND);
    if (n === null) return null;
    out[kind] = n;
  }
  return out;
};

const parseLoot = (raw: unknown): Loot[] | null => {
  if (raw === undefined) return [];
  if (!Array.isArray(raw)) return null;
  const out: Loot[] = [];
  for (const t of raw as unknown[]) {
    if (!isRecord(t)) return null;
    if (typeof t.guild === 'string') out.push({ guild: t.guild });
    else if (typeof t.slot === 'number' && Number.isInteger(t.slot)) out.push({ slot: t.slot });
    else return null;
  }
  return out;
};

/** Warrior: a copied or pivoted Battle may open or close with a free Move into / out of the battle system. */
const warriorMove = (G: EmbergateState, pid: string, from: string, to: string): boolean => {
  const src = G.fleet[from]?.[pid];
  if (!src || src.fresh + src.dmg === 0 || !reachable(G, pid, from, src.dmg === 0).has(to)) return false;
  const { fresh, dmg } = src;
  src.fresh = 0;
  src.dmg = 0;
  addShips(G, to, pid, fresh, false);
  addShips(G, to, pid, dmg, true);
  say(G, 'move', pid, { from, to, n: fresh + dmg });
  gateToll(G, pid, to);
  return true;
};

/** Raid dice need a defending building here, or a defender with no buildings anywhere; a fresh defending starport with Hidden Harbors bars them. */
const raidAllowed = (G: EmbergateState, sys: string, def: string): boolean => {
  const here = bldsAt(G, sys).filter((b) => b.owner === def);
  const anywhere = Object.values(G.blds).some((list) => list.some((b) => b.owner === def));
  if (here.length === 0 && anywhere) return false;
  return !(hasPerk(G, def, 'harbors') && here.some((b) => b.kind === 'port' && !b.dmg));
};

const battle: Handler = ({ G, pid, random }, { sys, defender, dice, ransack, loot, moveFrom, moveAfter, focus }) => {
  const s = str(sys);
  const def = str(defender);
  const counts = parseDice(dice);
  if (!s || !def || !counts || def === pid || !G.p[def]) return false;
  const total = counts.skirmish + counts.assault + counts.raid;
  const from = str(moveFrom);
  const after = str(moveAfter);
  const free = G.turn?.mode === 'copy' || G.turn?.mode === 'pivot';
  const mayMove = free && hasPerk(G, pid, 'warMove');
  if ((from !== null || after !== null) && (!mayMove || (from !== null && after !== null) || from === s || after === s)) return false;
  if (from !== null && !warriorMove(G, pid, from, s)) return false;
  const fresh = stackOf(G, s, pid).fresh;
  const bonus = (SYS_BY_ID[s]?.kind === 'gate' && hasPerk(G, pid, 'BC08') ? 2 : 0) + (hasPerk(G, pid, 'committed') ? 2 : 0);
  if (total < 1 || total > fresh + bonus) return false;
  if (!rivalsAt(G, s, pid).includes(def)) return false;
  if (counts.raid > 0 && !raidAllowed(G, s, def)) return false;
  const pick = int(ransack, 0, G.court.row.length - 1);
  if (ransack !== undefined && ransack !== null && pick === null) return false;
  const picks = parseLoot(loot);
  if (picks === null) return false;
  resolveBattle(G, random, pid, { sys: s, defender: def, counts, ransack: pick, loot: picks, focus: focus === true });
  if (after !== null) warriorMove(G, pid, s, after);
  return true;
};

const influence: Handler = ({ G, pid }, { card }) => {
  const i = int(card);
  const slot = i === null ? null : G.court.row[i];
  if (!slot || i === null || !placeAgent(G, pid, i)) return false;
  say(G, 'influence', pid, { card: slot.card, n: 1 });
  return true;
};

/** Feastbringer: a copied or pivoted Secure may Influence just before or after. */
const secure: Handler = (c, { card, choice, inf, infAfter }) => {
  const i = int(card);
  if (i === null) return false;
  const extra = int(inf, 0, c.G.court.row.length - 1);
  const copied = c.G.turn?.mode === 'copy' || c.G.turn?.mode === 'pivot';
  if (inf !== undefined && (extra === null || !copied || !hasPerk(c.G, c.pid, 'charisma'))) return false;
  if (extra !== null && infAfter !== true && !placeAgent(c.G, c.pid, extra)) return false;
  if (!secureCard(c, i, choice)) return false;
  if (extra !== null && infAfter === true) placeAgent(c.G, c.pid, extra);
  return true;
};

export const HANDLERS: Readonly<Record<ActionKind, Handler>> = { tax, build, repair, move, battle, influence, secure };
