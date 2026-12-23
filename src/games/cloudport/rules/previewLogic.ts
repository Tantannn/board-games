import { MORTGAGE_LOAN, MORTGAGE_REDEEM, MIN_SHARE_PRICE, type CargoId, type SpotId } from '../constants';
import type { Ship } from '../types';
import { shareValue } from './moneyLogic';
import { shipPrice, spotPrice } from './placeLogic';

export interface Preview {
  /** Change in cash now. */
  readonly cash: number;
  /** Change in net worth at current prices (side-bet and crew payouts are not counted). */
  readonly netWorth: number;
}

/** Boarding an airship slot costs cash; it is an expense until the run pays out. */
export const previewShip = (ships: readonly Ship[], index: number, cash: number, broke: boolean): Preview | null => {
  const price = shipPrice(ships, index, cash, broke);
  return price === null ? null : { cash: -price, netWorth: -price };
};

export const previewSpot = (
  spots: Readonly<Record<SpotId, string | null>>, spot: SpotId, cash: number,
): Preview | null => {
  const price = spotPrice(spots, spot, cash);
  return price === null ? null : { cash: -price, netWorth: -price };
};

/** Admiral buys a share: pays the price, gains its current value. */
export const previewBuy = (track: Readonly<Record<CargoId, number>>, cargo: CargoId): Preview => {
  const price = Math.max(MIN_SHARE_PRICE, shareValue(track, cargo));
  return { cash: -price, netWorth: shareValue(track, cargo) - price };
};

/** Mortgage: +12 cash but the share now counts -15 against you. */
export const previewMortgage = (): Preview => ({ cash: MORTGAGE_LOAN, netWorth: MORTGAGE_LOAN - MORTGAGE_REDEEM });

/** Redeem: pay 15 to remove the -15 debt, so net worth is unchanged. */
export const previewRedeem = (): Preview => ({ cash: -MORTGAGE_REDEEM, netWorth: 0 });

