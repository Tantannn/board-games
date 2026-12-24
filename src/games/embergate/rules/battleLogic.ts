import type { RandomAPI } from 'boardgame.io/dist/types/src/plugins/random/random';
import { DICE, DIE_KINDS, GUILD_RAID, SLOT_KEYS, isGuild, type DieKind, type Face } from '../constants';
import { refillCourt } from './courtLogic';
import type { DiceCounts, EmbergateState, Stack } from '../types';
import { provokeUnrest, say } from './helpers';
import { bldsAt, clusterRes, iconsOf, rivalsAt, stackOf } from './mapLogic';
import { SYS_BY_ID } from './mapData';
import { hasPerk } from './perks';
import { stealGuild, stealRes } from './theft';

interface Rolled { readonly kind: DieKind; face: Face }

const dieFace = (random: RandomAPI, kind: DieKind): Face => DICE[kind][random.Die(6) - 1] ?? DICE[kind][0];

const roll = (random: RandomAPI, counts: DiceCounts): Rolled[] =>
  DIE_KINDS.flatMap((kind) => Array.from({ length: counts[kind] }, (): Rolled => ({ kind, face: dieFace(random, kind) })));

/** Rerolls up to `limit` dice of one kind whose face is `poor`. */
const reroll = (random: RandomAPI, dice: Rolled[], kind: DieKind, limit: number, poor: (f: Face) => boolean): void => {
  let left = limit;
  for (const d of dice) {
    if (left <= 0) return;
    if (d.kind !== kind || !poor(d.face)) continue;
    d.face = dieFace(random, kind);
    left -= 1;
  }
};

/** Weapon icons from tokens and Guild cards. */
export const weaponIcons = (G: EmbergateState, pid: string): number => {
  const p = G.p[pid];
  return p ? p.res.arms + iconsOf(p, 'arms') : 0;
};

/** Hits land on fresh ships first (damaging them); `focus` finishes damaged ships first instead. Returns ships destroyed. */
export const hitStack = (s: Stack, hits: number, focus = false): number => {
  let destroyed = 0;
  for (let i = 0; i < hits; i += 1) {
    if (focus && s.dmg > 0) { s.dmg -= 1; destroyed += 1; } else if (s.fresh > 0) { s.fresh -= 1; s.dmg += 1; } else if (s.dmg > 0) { s.dmg -= 1; destroyed += 1; }
  }
  return destroyed;
};

const trophy = (G: EmbergateState, to: string, from: string, kind: 'ship' | 'city' | 'port', n = 1): void => {
  for (let i = 0; i < n; i += 1) G.p[to]?.trophies.push({ from, kind });
};

/** Hits on a player's ships in a system; destroyed ships become trophies for `to`. */
const hitShips = (G: EmbergateState, sys: string, victim: string, to: string, hits: number, focus = false): void => {
  const s = G.fleet[sys]?.[victim];
  if (s) trophy(G, to, victim, 'ship', hitStack(s, hits, focus));
};

const hitBuildings = (G: EmbergateState, sys: string, victim: string, attacker: string, hits: number, pick: number | null): void => {
  const list = bldsAt(G, sys).filter((b) => b.owner === victim).sort((a, b) => Number(a.dmg) - Number(b.dmg));
  let left = hits;
  for (const b of list) {
    if (left <= 0) break;
    left -= 1;
    if (!b.dmg) { b.dmg = true; continue; }
    G.blds[sys] = bldsAt(G, sys).filter((x) => x !== b);
    trophy(G, attacker, victim, b.kind);
    if (b.kind === 'city') {
      const own = SYS_BY_ID[sys]?.res;
      for (const res of own ? [own] : clusterRes(SYS_BY_ID[sys]?.cluster ?? -1)) provokeUnrest(G, attacker, res);
      ransack(G, attacker, victim, pick);
    }
  }
};

/** Destroying a city makes the attacker Secure a Court card the victim has agents on (their pick, else the first). */
const ransack = (G: EmbergateState, attacker: string, victim: string, pick: number | null): void => {
  if (hasPerk(G, victim, 'beloved')) return;
  const eligible = (i: number): boolean => G.court.row[i]?.agents.includes(victim) ?? false;
  const idx = pick !== null && eligible(pick) ? pick : G.court.row.findIndex((_, i) => eligible(i));
  const slot = G.court.row[idx];
  if (!slot) return;
  const taker = G.p[attacker];
  for (const owner of slot.agents) {
    const p = G.p[owner];
    if (owner === attacker) { if (p) p.agents += 1; } else taker?.trophies.push({ from: owner, kind: 'agent' });
  }
  if (isGuild(slot.card)) taker?.guilds.push(slot.card);
  else G.court.discard.push(slot.card);
  refillCourt(G, idx);
  say(G, 'ransack', attacker, { victim, card: slot.card });
};

/** Elder's Beloved: after defending, if the attacker took Trophies, the defender may Influence (their fullest card, else the first). */
const beloved = (G: EmbergateState, defender: string): void => {
  const p = G.p[defender];
  if (!p || p.agents <= 0 || !hasPerk(G, defender, 'beloved')) return;
  const mine = (i: number): number => G.court.row[i]?.agents.filter((a) => a === defender).length ?? 0;
  const idx = G.court.row.reduce<number>((best, slot, i) => (slot && (best < 0 || mine(i) > mine(best)) ? i : best), -1);
  const slot = G.court.row[idx];
  if (!slot) return;
  p.agents -= 1;
  slot.agents.push(defender);
  say(G, 'influence', defender, { card: slot.card, n: 1 });
};

export type Loot = { readonly slot: number } | { readonly guild: string };

/** The raider spends keys on the targets they chose, in order; each costs its printed key cost. */
const steal = (G: EmbergateState, attacker: string, victim: string, keys: number, loot: readonly Loot[]): number => {
  const v = G.p[victim];
  if (!v) return 0;
  let left = keys;
  let taken = 0;
  for (const target of loot) {
    if ('guild' in target) {
      const cost = GUILD_RAID[target.guild] ?? 99;
      if (left < cost || !stealGuild(G, attacker, victim, target.guild)) continue;
      left -= cost;
    } else {
      const res = v.slots[target.slot];
      const cost = SLOT_KEYS[target.slot] ?? 99;
      if (!res || left < cost || !stealRes(G, attacker, victim, res, target.slot)) continue;
      left -= cost;
    }
    taken += 1;
  }
  return taken;
};

export interface BattleParams {
  sys: string;
  defender: string;
  counts: DiceCounts;
  ransack: number | null;
  loot?: readonly Loot[];
  /** Attacker finishes damaged defending ships before damaging fresh ones. */
  focus?: boolean;
}

export const resolveBattle = (G: EmbergateState, random: RandomAPI, pid: string, { sys, defender, counts, ransack: pick, loot = [], focus = false }: BattleParams): void => {
  const mine = stackOf(G, sys, pid);
  const theirs = stackOf(G, sys, defender);
  const allFresh = mine.dmg === 0;
  const startFresh = mine.fresh;
  const defFresh = theirs.fresh;

  // Railgun Arrays: the attacker takes 1 hit before collecting dice.
  if (hasPerk(G, defender, 'railgun') && defFresh > 0) hitShips(G, sys, pid, defender, 1);

  const dice = roll(random, counts);
  const weapons = weaponIcons(G, pid);
  if (counts.skirmish > 0 && hasPerk(G, pid, 'BC13')) reroll(random, dice, 'skirmish', weapons, (f) => f.ship === 0);
  if (hasPerk(G, pid, 'torpedoes')) reroll(random, dice, 'assault', startFresh, (f) => f.self + f.icpt > 0 || f.ship + f.bld === 0);

  const sum = (key: keyof Face, kind?: DieKind): number => dice.reduce((n, d) => (kind === undefined || d.kind === kind ? n + d.face[key] : n), 0);
  const raidBld = sum('bld', 'raid');
  const assaultBld = sum('bld') - raidBld;
  const keys = sum('keys');

  const shipHits = sum('ship');
  // Intercept happens once per battle: 1 hit per fresh defending ship.
  let intercepts = sum('icpt');
  if (hasPerk(G, defender, 'mirror') && counts.assault > 0) intercepts += 1;
  if (allFresh && hasPerk(G, pid, 'signal') && intercepts > 0) intercepts -= 1;
  const selfHits = sum('self') + (intercepts > 0 ? defFresh : 0);
  const bldHits = assaultBld + raidBld;

  const trophiesBefore = G.p[pid]?.trophies.length ?? 0;
  // Hits meant for ships spill onto buildings once no defending ship is left.
  const spill = Math.max(0, shipHits - (theirs.fresh * 2 + theirs.dmg));
  hitShips(G, sys, defender, pid, shipHits, focus);
  hitShips(G, sys, pid, defender, selfHits);
  hitBuildings(G, sys, defender, pid, bldHits + spill, pick);
  const after = stackOf(G, sys, pid);
  const survives = after.fresh + after.dmg > 0;
  const stolen = keys > 0 && counts.raid > 0 && survives ? steal(G, pid, defender, keys, loot) : 0;
  if (hasPerk(G, pid, 'drones') && after.dmg > 0) {
    const real = G.fleet[sys]?.[pid];
    if (real) { real.dmg -= 1; real.fresh += 1; }
  }
  if ((G.p[pid]?.trophies.length ?? 0) > trophiesBefore) beloved(G, defender);
  say(G, 'battle', pid, { sys, defender, dice: dice.length, ship: shipHits, bld: bldHits, self: selfHits, stolen });
};

export const canBattleAt = (G: EmbergateState, pid: string, sys: string, defender: string): boolean =>
  rivalsAt(G, sys, pid).includes(defender);
