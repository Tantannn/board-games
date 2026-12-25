import type { Res } from '../constants';
import type { EmbergateState } from '../types';
import { gainToken, isRes, isSeat, say } from './helpers';
import { hasPerk } from './perks';
import { nextMarkerValue } from './scoreLogic';

/** Optional extras that leaders and guilds attach to declaring an ambition. */
export interface DeclareExtra {
  readonly give?: string;
  readonly gain?: Res;
  readonly peek?: string;
  readonly influence?: readonly number[];
}

const leastPowerRival = (G: EmbergateState, pid: string): string | null => {
  const rivals = Object.keys(G.p).filter((id) => id !== pid);
  return rivals.reduce<string | null>((best, id) => (best === null || (G.p[id]?.power ?? 0) < (G.p[best]?.power ?? 0) ? id : best), null);
};

/** Reads the extras a client sent; anything malformed is left out. */
export const parseExtra = (raw: Readonly<Record<string, unknown>>): DeclareExtra => ({
  ...(typeof raw.give === 'string' ? { give: raw.give } : {}),
  ...(isRes(raw.gain) ? { gain: raw.gain } : {}),
  ...(typeof raw.peek === 'string' ? { peek: raw.peek } : {}),
  ...(Array.isArray(raw.influence) ? { influence: (raw.influence as unknown[]).filter((x): x is number => typeof x === 'number') } : {}),
});

/** A marker must be free, and Feastbringer must have the Guild card to give away. */
export const canDeclare = (G: Pick<EmbergateState, 'p' | 'chapter' | 'markers'>, pid: string, extra: DeclareExtra = {}): boolean => {
  const p = G.p[pid];
  if (!p || nextMarkerValue(G) === null) return false;
  const gift = extra.give ?? p.guilds[0];
  return !hasPerk(G, pid, 'generous') || (gift !== undefined && p.guilds.includes(gift));
};

export const declareAmbition = (G: EmbergateState, pid: string, amb: string, extra: DeclareExtra = {}): boolean => {
  const value = nextMarkerValue(G);
  const p = G.p[pid];
  if (value === null || !p || !canDeclare(G, pid, extra)) return false;
  const generous = hasPerk(G, pid, 'generous');
  const heir = generous ? leastPowerRival(G, pid) : null;
  const gift = extra.give ?? p.guilds[0];

  G.markers.push({ amb: amb as never, value, by: pid });
  say(G, 'declare', pid, { amb, first: value[0], second: value[1] });
  if (G.round) G.round.declared = true;
  if (generous && heir !== null && gift !== undefined) {
    p.guilds = p.guilds.filter((g) => g !== gift);
    G.p[heir]?.guilds.push(gift);
  }
  if (hasPerk(G, pid, 'ambitious') && isRes(extra.gain)) gainToken(G, pid, extra.gain);
  const target = extra.peek;
  if (hasPerk(G, pid, 'BC17') && target !== pid && isSeat(G, target)) {
    G.peek[pid] = { target, cards: [...(G.hands[target] ?? [])] };
  }
  if (hasPerk(G, pid, 'bold')) {
    for (const i of new Set(extra.influence ?? [])) {
      const slot = G.court.row[i];
      if (!slot || p.agents <= 0) continue;
      p.agents -= 1;
      slot.agents.push(pid);
    }
  }
  return true;
};
