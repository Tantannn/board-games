import {
  INCOME_TYPE, MEGASTRUCTURE_LIMIT, SECTOR_BY_ID,
  type RoleId, type SectorId, type SectorType,
} from '../constants';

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
export const checkBuildable = (card: SectorId, station: readonly SectorId[]): BuildCheck => {
  if (card === 'encryptedCache') return 'locked';
  if (card === 'megastructure' && station.length >= MEGASTRUCTURE_LIMIT) return 'megastructure';
  if (hasSector(station, card) && !hasSector(station, 'megaprinter')) return 'duplicate';
  return 'ok';
};

export const incomeTypeOf = (role: RoleId): SectorType | null =>
  role in INCOME_TYPE ? INCOME_TYPE[role as keyof typeof INCOME_TYPE] : null;

/** Omni-Relay counts as every type for income. */
export const incomeCount = (station: readonly SectorId[], type: SectorType): number =>
  station.filter((s) => sectorType(s) === type || s === 'omniRelay').length;

/** Warmonger price: cost - 1, +1 when a Deflector Grid guards the other sectors. */
export const destroyCost = (station: readonly SectorId[], index: number): number => {
  const target = station[index];
  if (target === undefined) return Infinity;
  const guarded = target !== 'deflectorGrid' && hasSector(station, 'deflectorGrid') ? 1 : 0;
  return Math.max(0, baseCost(target) - 1) + guarded;
};
