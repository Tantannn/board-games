import type { FnContext } from 'boardgame.io';
import type { INVALID_MOVE } from 'boardgame.io/core';
import { ROLE, ROLE_IDS, SECTOR_BY_ID, type RoleId, type SectorId } from '../constants';
import type { OncePerTurn, StarholdState, TurnState } from '../types';

export type MoveCtx = FnContext<StarholdState> & { playerID: string };
export type MoveFn = (c: MoveCtx, ...args: unknown[]) => typeof INVALID_MOVE | void;

// Secret state (decks, hands) is hidden from clients, so a client cannot simulate any move.
export const serverMove = (move: MoveFn) => ({ client: false as const, move });

export const isRole = (x: unknown): x is RoleId => ROLE_IDS.some((r) => r === x);
export const isSectorId = (x: unknown): x is SectorId => typeof x === 'string' && x in SECTOR_BY_ID;
export const isIndex = (x: unknown, length: number): x is number =>
  typeof x === 'number' && Number.isInteger(x) && x >= 0 && x < length;
export const isIndexList = (x: unknown, length: number): x is number[] =>
  Array.isArray(x) && x.every((i) => isIndex(i, length)) && new Set(x).size === x.length;

export interface ActiveTurn { call: RoleId; actor: string; turn: TurnState }

/** The caller's live turn, or null when it is not their turn or scanned cards are still waiting. */
export const myTurn = (G: StarholdState, playerID: string): ActiveTurn | null => {
  if (G.stage.kind !== 'turn' || G.stage.actor !== playerID) return null;
  if (G.left.includes(playerID) || G.stage.turn.pending.length > 0) return null;
  return G.stage;
};

export const canUse = (t: ActiveTurn, key: OncePerTurn): boolean => !t.turn.used.includes(key);

// Aegis Tech shields its holder's sectors, unless that role was eliminated this round.
export const shielded = (G: StarholdState, target: string): boolean =>
  (G.picks[target] ?? []).includes(ROLE.aegisTech) && G.eliminated !== ROLE.aegisTech;

/** A sector left a station: any Holo-Designer gold on it goes back to the Bank. */
export const dropMark = (G: StarholdState, owner: string, sector: SectorId): void => {
  const me = G.players[owner];
  if (!me || me.station.includes(sector)) return;
  me.marks = me.marks.filter((m) => m !== sector);
};

export const removeAt = <T,>(list: T[], indexes: readonly number[]): T[] => {
  const gone = new Set(indexes);
  const removed = list.filter((_, i) => gone.has(i));
  const kept = list.filter((_, i) => !gone.has(i));
  list.length = 0;
  list.push(...kept);
  return removed;
};

export const inDeck = (G: StarholdState, role: RoleId): boolean => G.roleDeck.includes(role);
