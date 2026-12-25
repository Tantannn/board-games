import { GUILD_RES, RES, type Res } from '../constants';
import type { Bld, EmbergateState, PlayerState, Stack } from '../types';
import { ADJ, CLUSTERS, SYS_BY_ID, SYSTEMS, gateId, type SysDef } from './mapData';

export const sysOf = (id: string): SysDef | null => SYS_BY_ID[id] ?? null;

/** A covered cluster is gone: its planets, and its gate, which a path marker replaces. */
export const isLive = (G: Pick<EmbergateState, 'oop'>, id: string): boolean => {
  const s = sysOf(id);
  return s !== null && !G.oop.includes(s.cluster);
};
export const liveSystems = (G: Pick<EmbergateState, 'oop'>): SysDef[] => SYSTEMS.filter((s) => isLive(G, s.id));

export const stackOf = (G: Pick<EmbergateState, 'fleet'>, sys: string, pid: string): Stack => G.fleet[sys]?.[pid] ?? { fresh: 0, dmg: 0 };
export const bldsAt = (G: Pick<EmbergateState, 'blds'>, sys: string): Bld[] => G.blds[sys] ?? [];

/** Every player (but `pid`) with ships or buildings in a system. */
export const rivalsAt = (G: Pick<EmbergateState, 'p' | 'fleet' | 'blds'>, sys: string, pid: string): string[] =>
  Object.keys(G.p).filter((o) => o !== pid && (stackOf(G, sys, o).fresh + stackOf(G, sys, o).dmg > 0 || bldsAt(G, sys).some((b) => b.owner === o)));

/** Strictly more fresh ships than every single rival. Ties: nobody. */
export const controller = (G: Pick<EmbergateState, 'p' | 'fleet'>, sys: string): string | null => {
  const ranked = Object.keys(G.p).map((id) => ({ id, w: stackOf(G, sys, id).fresh })).sort((a, b) => b.w - a.w);
  const [top, next] = ranked;
  return top && top.w > 0 && top.w > (next?.w ?? 0) ? top.id : null;
};

export const addShips = (G: EmbergateState, sys: string, pid: string, n: number, damaged: boolean): void => {
  const at = (G.fleet[sys] ??= {});
  const stack = (at[pid] ??= { fresh: 0, dmg: 0 });
  if (damaged) stack.dmg += n; else stack.fresh += n;
};

/** Resource types of a cluster's planets: what a gate city yields. */
export const clusterRes = (cluster: number): Res[] =>
  [...new Set(SYSTEMS.filter((s) => s.cluster === cluster && s.res !== null).map((s) => s.res as Res))];

/** Resources of the covered planets, one entry per planet. */
export const coveredRes = (oop: readonly number[]): Res[] =>
  SYSTEMS.filter((s) => s.res !== null && oop.includes(s.cluster)).map((s) => s.res as Res);

/** Takes a building off the map; this turn's taxed marks ("system:index") follow the buildings behind it. */
export const removeBuilding = (G: EmbergateState, sys: string, idx: number): void => {
  G.blds[sys] = bldsAt(G, sys).filter((_, i) => i !== idx);
  if (!G.turn) return;
  G.turn.taxed = G.turn.taxed.flatMap((key) => {
    const [at, i] = key.split(':');
    const n = Number(i);
    if (at !== sys || n < idx) return [key];
    return n === idx ? [] : [`${sys}:${n - 1}`];
  });
};

/** A system holds a Loyal ship or building of this player. */
export const hasLoyal = (G: Pick<EmbergateState, 'fleet' | 'blds'>, sys: string, pid: string): boolean => {
  const s = stackOf(G, sys, pid);
  return s.fresh + s.dmg > 0 || bldsAt(G, sys).some((b) => b.owner === pid);
};

export const countCities = (G: Pick<EmbergateState, 'blds'>, pid: string): number =>
  Object.values(G.blds).reduce((n, list) => n + list.filter((b) => b.owner === pid && b.kind === 'city').length, 0);

export const iconsOf = (p: PlayerState, res: Res): number => p.guilds.filter((id) => GUILD_RES[id] === res).length;
export const tokensOf = (p: PlayerState): number => RES.reduce((n, r) => n + p.res[r], 0);

/** Live neighbours of a system; a path marker joins the two gates beside a covered cluster. */
export const neighbors = (G: Pick<EmbergateState, 'oop'>, id: string): string[] => {
  const base = (ADJ[id] ?? []).filter((n) => isLive(G, n));
  const s = sysOf(id);
  if (s?.kind !== 'gate') return base;
  const bridged = [1, -1].filter((d) => G.oop.includes((s.cluster + d + CLUSTERS) % CLUSTERS))
    .map((d) => gateId((s.cluster + 2 * d + 2 * CLUSTERS) % CLUSTERS));
  return [...base, ...bridged.filter((g) => isLive(G, g))];
};

export const adjacent = (G: Pick<EmbergateState, 'oop'>, a: string, b: string): boolean => neighbors(G, a).includes(b);
