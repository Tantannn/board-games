import type { AuctionType } from '../constants';
import { leftOf } from '../rules/seatLogic';
import type { Bid, ReliquaryState } from '../types';
import { passTurn } from './turnFlow';

/** Opens the auction named by the card. */
export const openSale = (
  G: ReliquaryState, seats: readonly string[], seller: string, cards: number[],
  type: Exclude<AuctionType, 'paired'>,
): void => {
  const lot = { seller, cards };
  switch (type) {
    case 'open':
      G.stage = { ...lot, kind: 'open', high: null, passed: [] };
      return;
    case 'single':
      G.stage = { ...lot, kind: 'single', high: null, queue: leftOf(seats, seller) };
      return;
    case 'sealed':
      G.sealedBids = {};
      G.stage = { ...lot, kind: 'sealed', waiting: [...seats] };
      return;
    case 'fixed':
      G.stage = { ...lot, kind: 'price' };
      return;
  }
};

/** Money moves (to the Auctioneer, or to the Bank if they buy), the lot is displayed, play passes on. */
export const sell = (
  G: ReliquaryState, seats: readonly string[], seller: string, buyer: Bid, cards: number[],
): void => {
  const { player, amount } = buyer;
  G.cash[player] = (G.cash[player] ?? 0) - amount;
  if (player !== seller) G.cash[seller] = (G.cash[seller] ?? 0) + amount;
  G.won[player]?.push(...cards);
  G.log.push({ kind: 'sold', player, seller, price: amount, cards });
  passTurn(G, seats, seller);
};
