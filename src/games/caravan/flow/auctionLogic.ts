import { isSetback, type SetbackId } from '../constants';
import type { CaravanState } from '../types';
import { eligibleAfter, sealsOf, tableauOf } from './flow';

/** Clockwise bidders after the trigger; the trigger always bids last. */
export const auctionOrder = (G: CaravanState, order: readonly string[], trigger: string): string[] => [
  ...eligibleAfter(G, order, trigger).filter((id) => id !== trigger),
  trigger,
];

export interface Lot { readonly tiles: number; readonly setbacks: SetbackId[] }

/** Winner takes the whole Market Row and swaps their bid Seal with the Bazaar Center (old one goes facedown). */
export const awardLot = (G: CaravanState, winner: string, seal: number): Lot => {
  const mine = sealsOf(G, winner);
  mine.up = mine.up.filter((s) => s !== seal);
  mine.down.push(G.center);
  G.center = seal;
  const tiles = G.market.length;
  const setbacks = G.market.filter(isSetback);
  tableauOf(G, winner).push(...G.market.filter((t) => !isSetback(t)));
  G.market = [];
  return { tiles, setbacks };
};
