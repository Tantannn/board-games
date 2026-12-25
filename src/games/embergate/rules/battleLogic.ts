import type { RandomAPI } from 'boardgame.io/dist/types/src/plugins/random/random';
import { DICE, DIE_KINDS, GUILD_RAID, SLOT_KEYS, type DieKind, type Face } from '../constants';
import type { ActCtx } from './actions';
import { takeCard } from './courtLogic';
import type { DiceCounts, EmbergateState, Stack } from '../types';
import { provokeUnrest, say } from './helpers';
import { bldsAt, clusterRes, iconsOf, removeBuilding, rivalsAt, stackOf } from './mapLogic';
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

/** One hit at a time, so spare hits finish a building the first ones damaged. A fallen city: Outrage, then ransack. */
const hitBuildings = (c: ActCtx, params: BattleParams, hits: number): void => {
  const { G, pid } = c;
  const { sys, defender, focus = false } = params;
  for (let left = hits; left > 0; left -= 1) {
    const list = bldsAt(G, sys);
    const prefer = list.findIndex((b) => b.owner === defender && b.dmg === focus);
    const idx = prefer >= 0 ? prefer : list.findIndex((b) => b.owner === defender);
    const b = list[idx];
    if (!b) return;
    if (!b.dmg) { b.dmg = true; continue; }
    const { kind } = b;
    removeBuilding(G, sys, idx);
    trophy(G, pid, defender, kind);
    if (kind !== 'city') continue;
    const own = SYS_BY_ID[sys]?.res;
    for (const res of own ? [own] : clusterRes(SYS_BY_ID[sys]?.cluster ?? -1)) provokeUnrest(G, pid, res);
    ransack(c, params);
  }
};

/** Destroying a city makes the attacker Secure a Court card the victim has agents on (their pick, else the first). */
const ransack = (c: ActCtx, { defender: victim, ransack: pick, choice }: BattleParams): void => {
  const { G, pid } = c;
  if (hasPerk(G, victim, 'beloved')) return;
  const eligible = (i: number): boolean => G.court.row[i]?.agents.includes(victim) ?? false;
  const idx = pick !== null && eligible(pick) ? pick : G.court.row.findIndex((_, i) => eligible(i));
  const slot = G.court.row[idx];
  const taker = G.p[pid];
  if (!slot || !taker) return;
  for (const owner of slot.agents) {
    if (owner === pid) taker.agents += 1;
    else taker.trophies.push({ from: owner, kind: 'agent' });
  }
  say(G, 'ransack', pid, { victim, card: slot.card });
  takeCard(c, idx, idx === pick ? choice : undefined);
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

/** Railgun Arrays: a defender with a fresh ship hits the attacker before dice are collected. */
const railgunFires = (G: Pick<EmbergateState, 'p' | 'fleet'>, sys: string, defender: string): boolean =>
  hasPerk(G, defender, 'railgun') && stackOf(G, sys, defender).fresh > 0;

/** Dice the attacker may collect: 1 per ship still fresh, plus bonus dice; none without a fresh ship to attack with. */
export const diceCap = (G: Pick<EmbergateState, 'p' | 'fleet'>, pid: string, sys: string, defender: string, arriving = 0): number => {
  const fresh = stackOf(G, sys, pid).fresh + arriving;
  if (fresh < 1) return 0;
  const bonus = (SYS_BY_ID[sys]?.kind === 'gate' && hasPerk(G, pid, 'BC08') ? 2 : 0) + (hasPerk(G, pid, 'committed') ? 2 : 0);
  return fresh - (railgunFires(G, sys, defender) ? 1 : 0) + bonus;
};

export interface BattleParams {
  sys: string;
  defender: string;
  counts: DiceCounts;
  ransack: number | null;
  /** For a ransacked Vox card: the choice its text asks for. */
  choice?: unknown;
  loot?: readonly Loot[];
  /** Attacker finishes damaged defending pieces before damaging fresh ones. */
  focus?: boolean;
  /** Galactic Rifles: shots from another system, so defences that hit the attacker stay quiet. */
  ranged?: boolean;
}

export const resolveBattle = (c: ActCtx, params: BattleParams): void => {
  const { G, random, pid } = c;
  const { sys, defender, counts, loot = [], focus = false, ranged = false } = params;
  const mine = stackOf(G, sys, pid);
  const theirs = stackOf(G, sys, defender);
  const allFresh = mine.dmg === 0;
  const defFresh = theirs.fresh;

  // Railgun Arrays: the attacker takes 1 hit before collecting dice.
  if (!ranged && railgunFires(G, sys, defender)) hitShips(G, sys, pid, defender, 1);
  const startFresh = stackOf(G, sys, pid).fresh;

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
  const after = stackOf(G, sys, pid);
  // Read before a ransacked card can place new ships here.
  const survives = after.fresh + after.dmg > 0;
  hitBuildings(c, params, bldHits + spill);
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
