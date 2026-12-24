import { ANCIENT_SLOT, BASE_SLOTS, BOARD_SLOTS, GUILD_RES, LOYAL, RES, SLOT_KEYS, SUPPLY, type Res } from '../constants';
import type { EmbergateState, LogEvent, Vars } from '../types';
import { hasPerk } from './perks';

export const say = (G: EmbergateState, key: string, player: string | null, vars: Vars = {}): void => {
  const event: LogEvent = { key, player, vars };
  G.log.push(event);
};

export const isRecord = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null;
export const isRes = (x: unknown): x is Res => RES.some((r) => r === x);

/** Indices of the open resource slots: 2 at the start, one more per city built, plus Ancient Holdings'. */
export const openSlots = (G: EmbergateState, pid: string): number[] => {
  const p = G.p[pid];
  if (!p) return [];
  const built = SUPPLY.cities - p.cities;
  const open = Array.from({ length: Math.min(BOARD_SLOTS, BASE_SLOTS + built) }, (_, i) => i);
  return hasPerk(G, pid, 'ancient') ? [...open, ANCIENT_SLOT] : open;
};
export const resCap = (G: EmbergateState, pid: string): number => openSlots(G, pid).length;

/** Gaining a token lets the owner re-seat every token: dearest open slots first. */
export const rearrangeFor = (G: EmbergateState, pid: string): void => {
  const p = G.p[pid];
  if (!p) return;
  const tokens = RES.flatMap((r) => Array.from({ length: p.res[r] }, () => r));
  const open = openSlots(G, pid).sort((a, b) => (SLOT_KEYS[b] ?? 0) - (SLOT_KEYS[a] ?? 0) || a - b);
  p.slots = p.slots.map(() => null);
  open.forEach((slot, i) => { p.slots[slot] = tokens[i] ?? null; });
};

/** Removing a token never re-seats the rest. Takes the cheapest slot holding it unless `slot` is given. */
export const removeToken = (G: EmbergateState, pid: string, res: Res, slot?: number): boolean => {
  const p = G.p[pid];
  if (!p || p.res[res] <= 0) return false;
  const holds = p.slots.flatMap((r, i) => (r === res ? [i] : []));
  const at = slot ?? holds.sort((a, b) => (SLOT_KEYS[a] ?? 0) - (SLOT_KEYS[b] ?? 0))[0];
  if (at === undefined || p.slots[at] !== res) return false;
  p.slots[at] = null;
  p.res[res] -= 1;
  return true;
};

export const hasRoom = (G: EmbergateState, pid: string): boolean => {
  const p = G.p[pid];
  return !!p && RES.reduce((n, r) => n + p.res[r], 0) < resCap(G, pid);
};

/** Take one token from the supply, if there is one and there is room. */
export const gainToken = (G: EmbergateState, pid: string, res: Res): boolean => {
  const p = G.p[pid];
  if (!p || G.supply[res] <= 0 || !hasRoom(G, pid)) return false;
  G.supply[res] -= 1;
  p.res[res] += 1;
  rearrangeFor(G, pid);
  return true;
};

export const loyalTo = (G: Pick<EmbergateState, 'p'>, pid: string, res: Res): boolean =>
  Object.entries(LOYAL).some(([id, r]) => r === res && hasPerk(G, pid, id));

/** Unrest blocks spending a resource in the Prelude, unless a loyal guild covers it. */
export const canSpend = (G: Pick<EmbergateState, 'p'>, pid: string, res: Res): boolean =>
  !(G.p[pid]?.unrest.includes(res)) || loyalTo(G, pid, res);

export const spendToken = (G: EmbergateState, pid: string, res: Res): boolean => {
  if (!removeToken(G, pid, res)) return false;
  G.supply[res] += 1;
  return true;
};

/** Discards every token of one resource back to the supply. */
export const dropTokens = (G: EmbergateState, pid: string, res: Res): void => {
  const p = G.p[pid];
  if (!p) return;
  G.supply[res] += p.res[res];
  p.res[res] = 0;
  p.slots = p.slots.map((r) => (r === res ? null : r));
};

/** A city fell: this player may no longer spend that resource and loses its tokens and guilds. */
export const provokeUnrest = (G: EmbergateState, pid: string, res: Res): void => {
  const p = G.p[pid];
  if (!p) return;
  // Already Outraged: no second agent, but the tokens and guild cards still go.
  if (!p.unrest.includes(res)) {
    p.unrest.push(res);
    if (p.agents > 0) p.agents -= 1;
  }
  dropTokens(G, pid, res);
  const lost = p.guilds.filter((id) => GUILD_RES[id] === res && LOYAL[id] !== res);
  p.guilds = p.guilds.filter((id) => !lost.includes(id));
  G.court.discard.push(...lost);
  say(G, 'unrest', pid, { res });
};

/** Moves one token between players; it returns to the supply if the receiver has no room. */
export const moveToken = (G: EmbergateState, from: string, to: string, res: Res, slot?: number): boolean => {
  const taker = G.p[to];
  if (!taker || !removeToken(G, from, res, slot)) return false;
  if (hasRoom(G, to)) { taker.res[res] += 1; rearrangeFor(G, to); } else G.supply[res] += 1;
  return true;
};

/** Discards a held Guild card to the Court discard pile. */
export const discardGuild = (G: EmbergateState, pid: string, id: string): boolean => {
  const p = G.p[pid];
  if (!p || !p.guilds.includes(id)) return false;
  p.guilds = p.guilds.filter((g) => g !== id);
  G.court.discard.push(id);
  return true;
};

/** Places one of the player's agents on a Court card. */
export const placeAgent = (G: EmbergateState, pid: string, idx: number): boolean => {
  const p = G.p[pid];
  const slot = G.court.row[idx];
  if (!p || !slot || p.agents <= 0) return false;
  p.agents -= 1;
  slot.agents.push(pid);
  return true;
};
