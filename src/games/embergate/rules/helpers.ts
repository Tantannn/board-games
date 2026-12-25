import { ANCIENT_SLOT, BASE_SLOTS, BOARD_SLOTS, GUILD_RES, LOYAL, RES, SLOT_KEYS, SUPPLY, type Res } from '../constants';
import type { EmbergateState, LogEvent, Vars } from '../types';
import { hasPerk } from './perks';

export const say = (G: EmbergateState, key: string, player: string | null, vars: Vars = {}): void => {
  const event: LogEvent = { key, player, vars };
  G.log.push(event);
};

export const isRecord = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null;
/** True only for a real seat: ids come from clients, so inherited names such as 'constructor' must not match. */
export const isSeat = (G: Pick<EmbergateState, 'p'>, id: unknown): id is string => typeof id === 'string' && Object.hasOwn(G.p, id);
export const isRes = (x: unknown): x is Res => RES.some((r) => r === x);

/** Indices of the open resource slots: 2 at the start, one more per city built, plus Ancient Holdings'. */
export const openSlots = (G: Pick<EmbergateState, 'p'>, pid: string): number[] => {
  const p = G.p[pid];
  if (!p) return [];
  const built = SUPPLY.cities - p.cities;
  const open = Array.from({ length: Math.min(BOARD_SLOTS, BASE_SLOTS + built) }, (_, i) => i);
  return hasPerk(G, pid, 'ancient') ? [...open, ANCIENT_SLOT] : open;
};
export const resCap = (G: Pick<EmbergateState, 'p'>, pid: string): number => openSlots(G, pid).length;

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

/** Opens a slot for `res`: a full board discards the tokens the owner marked as spare, else there is no room. */
const makeRoom = (G: EmbergateState, pid: string, res: Res): boolean => {
  const p = G.p[pid];
  if (!p) return false;
  const need = RES.reduce((n, r) => n + p.res[r], 0) + 1 - resCap(G, pid);
  if (need <= 0) return true;
  const drops = p.spare.filter((r) => r !== res).flatMap((r) => Array.from({ length: p.res[r] }, () => r)).slice(0, need);
  if (drops.length < need) return false;
  for (const r of drops) spendToken(G, pid, r);
  return true;
};

/** Take one token from the supply, if there is one and there is (or can be made) room. */
export const gainToken = (G: EmbergateState, pid: string, res: Res): boolean => {
  const p = G.p[pid];
  if (!p || G.supply[res] <= 0 || !makeRoom(G, pid, res)) return false;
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

/** Spends a token in the Prelude: it stays out of the supply until the Prelude ends. */
export const spendInPrelude = (G: EmbergateState, pid: string, res: Res): boolean => {
  if (!G.turn || !removeToken(G, pid, res)) return false;
  G.turn.spent.push(res);
  return true;
};

/** The first pip (or the end of the turn) ends the Prelude and returns its spent tokens. */
export const endPrelude = (G: EmbergateState): void => {
  const turn = G.turn;
  if (!turn) return;
  for (const res of turn.spent) G.supply[res] += 1;
  turn.spent = [];
  turn.pipped = true;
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

/** Hands a token already taken from someone to a player; it goes to the supply if they have no room. */
const receiveToken = (G: EmbergateState, to: string, res: Res): void => {
  const taker = G.p[to];
  if (taker && makeRoom(G, to, res)) { taker.res[res] += 1; rearrangeFor(G, to); } else G.supply[res] += 1;
};

/** Moves one token between players. */
export const moveToken = (G: EmbergateState, from: string, to: string, res: Res, slot?: number): boolean => {
  if (!G.p[to] || !removeToken(G, from, res, slot)) return false;
  receiveToken(G, to, res);
  return true;
};

/** Two players trade one token each. Both leave before either arrives, so full slots do not matter. */
export const swapTokens = (G: EmbergateState, a: string, give: Res, b: string, take: Res): boolean => {
  if (!removeToken(G, a, give) || !removeToken(G, b, take)) return false;
  receiveToken(G, a, take);
  receiveToken(G, b, give);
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
