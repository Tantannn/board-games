import { MORTGAGE_LOAN } from '../constants';
import { charge } from '../rules/moneyLogic';
import type { CloudportState } from '../types';

/**
 * Takes the winning bid. Mortgaging reveals a share, so the winner chooses unless there is nothing
 * to choose: every share is needed, or they are all the same cargo.
 */
export const collectBid = (G: CloudportState, winner: string, price: number): void => {
  const open = (G.shares[winner] ?? []).filter((s) => !s.mortgaged);
  const needed = Math.ceil((price - (G.cash[winner] ?? 0)) / MORTGAGE_LOAN);
  const choice = needed > 0 && needed < open.length && new Set(open.map((s) => s.cargo)).size > 1;
  if (choice) {
    G.stage = { kind: 'pay', actor: winner, price };
    return;
  }
  charge(G, winner, price);
  G.stage = { kind: 'buy', actor: winner };
};
