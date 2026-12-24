import {
  AMB_MARKERS, AMB_RANK, CITY_BONUS, MAX_MARKERS, SUPPLY, type AmbId,
} from '../constants';
import type { EmbergateState, Marker } from '../types';
import { SYSTEMS } from './mapData';
import { dropTokens, say } from './helpers';
import { iconsOf } from './mapLogic';
import { hasPerk } from './perks';

/** Markers this chapter, best first; a marker is gold once its flip chapter has ended. */
export const markerValues = (chapter: number): (readonly [number, number])[] =>
  AMB_MARKERS.map((m) => (chapter > m.flipAfter ? m.gold : m.blue)).sort((a, b) => b[0] - a[0]);

/** Declaring always takes the highest marker still available. */
export const nextMarkerValue = (G: Pick<EmbergateState, 'chapter' | 'markers'>): readonly [number, number] | null =>
  G.markers.length >= MAX_MARKERS ? null : markerValues(G.chapter)[G.markers.length] ?? null;

/** How strongly a player stands in one ambition; 0 = does not qualify. */
export const standingFor = (G: Pick<EmbergateState, 'p' | 'supply'>, pid: string, amb: AmbId): number => {
  const p = G.p[pid];
  if (!p) return 0;
  switch (amb) {
    case 'magnate': {
      // A cartel holds its resource's supply, and those tokens count as the owner's.
      const cartel = (hasPerk(G, pid, 'BC03') ? G.supply.alloy : 0) + (hasPerk(G, pid, 'BC06') ? G.supply.ember : 0);
      return p.res.alloy + p.res.ember + iconsOf(p, 'alloy') + iconsOf(p, 'ember') + cartel;
    }
    case 'jailer': {
      return p.captives.length;
    }
    case 'conqueror': return p.trophies.length;
    case 'curator': return p.res.relic + iconsOf(p, 'relic');
    case 'seer': return p.res.mind + iconsOf(p, 'mind');
    default: return 0;
  }
};

export const cityBonus = (G: Pick<EmbergateState, 'p'>, pid: string): number =>
  CITY_BONUS.slice(0, SUPPLY.cities - (G.p[pid]?.cities ?? SUPPLY.cities)).reduce<number>((a, b) => a + b, 0);

export interface AmbitionPayout { amb: AmbId; gains: Record<string, number> }

const DUMMY = '#';

/** 2 players: the resources of the covered planets sit on the ambition boxes and score as a third player. */
const dummyStanding = (G: Pick<EmbergateState, 'oop' | 'p'>, amb: AmbId): number => {
  if (Object.keys(G.p).length !== 2) return 0;
  const on = SYSTEMS.filter((s) => s.kind === 'planet' && G.oop.includes(s.cluster)).map((s) => s.res);
  const count = (...kinds: string[]): number => on.filter((r) => r !== null && kinds.includes(r)).length;
  switch (amb) {
    case 'magnate': return count('alloy', 'ember');
    case 'conqueror': return count('arms');
    case 'curator': return count('relic');
    case 'seer': return count('mind');
    default: return 0;
  }
};

/** Elder's Just / Warrior's Violent: no second-place Power, but first place also takes second-place Power. */
const SOFTEN = { jailer: 'just', seer: 'violent' } as const satisfies Partial<Record<AmbId, string>>;

const soften = (G: EmbergateState, amb: AmbId, gains: Record<string, number>, first: string | null, second: number): Record<string, number> => {
  const perk = (SOFTEN as Partial<Record<AmbId, string>>)[amb];
  if (perk === undefined) return gains;
  const out = { ...gains };
  for (const id of Object.keys(out)) {
    if (!hasPerk(G, id, perk)) continue;
    if (id === first) out[id] = (out[id] ?? 0) + second;
    else delete out[id];
  }
  return out;
};

/** Only the highest marker in each box scores. Tie for 1st: they take 2nd place and nobody else scores. Tie for 2nd: nothing. */
export const scoreAmbition = (G: EmbergateState, amb: AmbId, markers: readonly Marker[]): AmbitionPayout => {
  const best = markers.reduce((a, b) => (b.value[0] > a.value[0] ? b : a));
  const standings = [...Object.keys(G.p).map((id) => ({ id, s: standingFor(G, id, amb) })), { id: DUMMY, s: dummyStanding(G, amb) }];
  const ranked = standings.filter((x) => x.s > 0).sort((a, b) => b.s - a.s);
  const gains: Record<string, number> = {};
  const top = ranked[0];
  if (!top) return { amb, gains };
  const firsts = ranked.filter((x) => x.s === top.s);
  if (firsts.length > 1) {
    for (const f of firsts) if (f.id !== DUMMY) gains[f.id] = best.value[1];
    return { amb, gains: soften(G, amb, gains, null, best.value[1]) };
  }
  if (top.id !== DUMMY) {
    gains[top.id] = best.value[0] + cityBonus(G, top.id);
  }
  const next = ranked.find((x) => x.s < top.s);
  const seconds = next ? ranked.filter((x) => x.s === next.s) : [];
  if (seconds.length === 1 && seconds[0] && seconds[0].id !== DUMMY) gains[seconds[0].id] = best.value[1];
  return { amb, gains: soften(G, amb, gains, top.id === DUMMY ? null : top.id, best.value[1]) };
};

const dropEmber = (G: EmbergateState): void => {
  for (const id of Object.keys(G.p).filter((p) => hasPerk(G, p, 'drinkerTycoon'))) dropTokens(G, id, 'ember');
};

/** Cartels: after Tycoon scores, every Rival discards all of the cartel's resource. */
const cartelSweep = (G: EmbergateState): void => {
  for (const [card, res] of [['BC03', 'alloy'], ['BC06', 'ember']] as const) {
    for (const holder of Object.keys(G.p).filter((id) => hasPerk(G, id, card))) {
      for (const rival of Object.keys(G.p).filter((id) => id !== holder)) dropTokens(G, rival, res);
    }
  }
};

export const scoreChapter = (G: EmbergateState): AmbitionPayout[] => {
  const out: AmbitionPayout[] = [];
  for (const amb of Object.keys(AMB_RANK) as AmbId[]) {
    const markers = G.markers.filter((m) => m.amb === amb);
    if (markers.length === 0) continue;
    const payout = scoreAmbition(G, amb, markers);
    for (const [id, n] of Object.entries(payout.gains)) {
      const p = G.p[id];
      if (p) p.power += n;
      if (n > 0) say(G, 'score', id, { amb, n });
    }
    out.push(payout);
    if (amb === 'magnate') { cartelSweep(G); dropEmber(G); }
  }
  return out;
};
