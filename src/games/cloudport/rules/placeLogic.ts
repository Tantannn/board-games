import { CARGOS, SPOT_COST, SPOT_IDS, type SpotId } from '../constants';
import type { Ship } from '../types';

/** Cheapest open crew slot, or null when full or already arrived. */
export const openSlot = (ship: Ship): number | null => {
  if (ship.status !== 'sailing') return null;
  const i = ship.crew.indexOf(null);
  return i < 0 ? null : i;
};

export const slotPrice = (ship: Ship, slot: number): number => CARGOS[ship.cargo].costs[slot] ?? 0;

/** Price to board this airship, or null when the player cannot with the cash in hand. */
export const shipPrice = (ships: readonly Ship[], index: number, cash: number): number | null => {
  const ship = ships[index];
  if (!ship) return null;
  const slot = openSlot(ship);
  if (slot === null) return null;
  const price = slotPrice(ship, slot);
  return price <= cash ? price : null;
};

export const spotPrice = (
  spots: Readonly<Record<SpotId, string | null>>, spot: SpotId, cash: number,
): number | null => {
  if (spots[spot] !== null) return null;
  if (spot === 'mate' && spots.captain === null) return null;
  return SPOT_COST[spot] <= cash ? SPOT_COST[spot] : null;
};

/** False = the player may skip. The free Underwriter carries a liability, so it never forces a placement. */
export const mustPlace = (
  ships: readonly Ship[], spots: Readonly<Record<SpotId, string | null>>, cash: number,
): boolean =>
  ships.some((_, i) => shipPrice(ships, i, cash) !== null)
  || SPOT_IDS.some((s) => s !== 'underwriter' && spotPrice(spots, s, cash) !== null);
