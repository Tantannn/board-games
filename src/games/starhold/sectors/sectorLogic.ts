import {
  INCOME_TYPE, MEGASTRUCTURE_LIMIT, RANK_EIGHT, SECTOR_BY_ID,
  type RoleId, type SectorId, type SectorType,
} from '../constants';
import type { TurnState } from '../types';

export const hasSector = (station: readonly SectorId[], id: SectorId): boolean => station.includes(id);

export const sectorType = (id: SectorId): SectorType => SECTOR_BY_ID[id].type;
export const baseCost = (id: SectorId): number => SECTOR_BY_ID[id].cost;

/** Megastructure counts as two sectors toward a finished station. */
export const stationSize = (station: readonly SectorId[]): number =>
  station.length + (hasSector(station, 'megastructure') ? 1 : 0);

export const isComplete = (station: readonly SectorId[], goal: number): boolean => stationSize(station) >= goal;

/** Credits to build `card` before any payment alternatives (Scaffold, Crypt, Cove cards). */
export const buildCost = (card: SectorId, station: readonly SectorId[]): number => {
  const cost = baseCost(card);
  const discount = sectorType(card) === 'experimental' && hasSector(station, 'autoFoundry') ? 1 : 0;
  return Math.max(0, cost - discount);
};

export type BuildCheck = 'ok' | 'locked' | 'duplicate' | 'megastructure';

/** Static rules for putting `card` into `station`; limits per turn are checked by the caller. */
export const checkBuildable = (card: SectorId, station: readonly SectorId[], allowDuplicate = false): BuildCheck => {
  if (card === 'encryptedCache') return 'locked';
  if (card === 'megastructure' && station.length >= MEGASTRUCTURE_LIMIT) return 'megastructure';
  if (hasSector(station, card) && !allowDuplicate && !hasSector(station, 'megaprinter')) return 'duplicate';
  return 'ok';
};

/** Builds that skip the per-turn limit: Shuttle Bay, and the card the Corporate Spy just took. */
export const isFreeBuild = (card: SectorId, turn: Pick<TurnState, 'spyCard' | 'spyBuilt'>): boolean =>
  card === 'shuttleBay' || (turn.spyCard === card && !turn.spyBuilt);

/** Rank 8 abilities come at the end of the turn: using one closes construction. */
export const buildClosed = (call: RoleId, turn: Pick<TurnState, 'used'>): boolean =>
  RANK_EIGHT.includes(call) && turn.used.includes('ability');

export const incomeTypeOf = (role: RoleId): SectorType | null =>
  role in INCOME_TYPE ? INCOME_TYPE[role as keyof typeof INCOME_TYPE] : null;

/** Omni-Relay counts as every type for income. */
export const incomeCount = (station: readonly SectorId[], type: SectorType): number =>
  station.filter((s) => sectorType(s) === type || s === 'omniRelay').length;

/** Does this sector carry a Holo-Designer token? Same-name copies are interchangeable: the first ones carry them. */
export const isMarked = (station: readonly SectorId[], index: number, marks: readonly SectorId[]): boolean => {
  const id = station[index];
  const earlier = station.slice(0, index).filter((s) => s === id).length;
  return marks.filter((m) => m === id).length > earlier;
};

/** Tokens left once the sector at `index` leaves the station (its own token goes back to the Bank). */
export const marksWithout = (station: readonly SectorId[], index: number, marks: readonly SectorId[]): SectorId[] => {
  if (!isMarked(station, index, marks)) return [...marks];
  const at = marks.findIndex((m) => m === station[index]);
  return marks.filter((_, i) => i !== at);
};

/** Warmonger price: cost - 1, +1 when a Deflector Grid guards the other sectors. */
export const destroyCost = (station: readonly SectorId[], index: number, marks: readonly SectorId[] = []): number => {
  const target = station[index];
  if (target === undefined) return Infinity;
  const guarded = target !== 'deflectorGrid' && hasSector(station, 'deflectorGrid') ? 1 : 0;
  return Math.max(0, baseCost(target) + (isMarked(station, index, marks) ? 1 : 0) - 1) + guarded;
};
