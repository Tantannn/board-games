import { MORTGAGE_LOAN, MORTGAGE_REDEEM, TRACK, type CargoId } from '../constants';
import type { CloudportState, Share } from '../types';

/** What a player can raise money from right now. */
export interface Wallet { readonly cash: number; readonly unmortgaged: number }

export const unmortgaged = (shares: readonly Share[]): number => shares.filter((s) => !s.mortgaged).length;

export const walletOf = (G: CloudportState, id: string): Wallet =>
  ({ cash: G.cash[id] ?? 0, unmortgaged: unmortgaged(G.shares[id] ?? []) });

/** CPR-027: no cash and nothing left to mortgage. */
export const isBroke = (w: Wallet): boolean => w.cash === 0 && w.unmortgaged === 0;

export const spendable = (w: Wallet): number => w.cash + w.unmortgaged * MORTGAGE_LOAN;

export const shareValue = (track: Readonly<Record<CargoId, number>>, cargo: CargoId): number =>
  TRACK[track[cargo]] ?? 0;

export const fortune = (cash: number, shares: readonly Share[], track: Readonly<Record<CargoId, number>>): number =>
  shares.reduce((sum, s) => sum + shareValue(track, s.cargo) - (s.mortgaged ? MORTGAGE_REDEEM : 0), cash);

export const mortgageShare = (G: CloudportState, id: string, index: number): boolean => {
  const share = G.shares[id]?.[index];
  if (!share || share.mortgaged) return false;
  share.mortgaged = true;
  G.cash[id] = (G.cash[id] ?? 0) + MORTGAGE_LOAN;
  G.log.push({ kind: 'mortgage', player: id, cargo: share.cargo });
  return true;
};

/** Forced payment: mortgages as needed; anything still missing is covered by the Bank. Returns what was paid. */
export const charge = (G: CloudportState, id: string, amount: number): number => {
  const shares = G.shares[id] ?? [];
  for (let i = 0; i < shares.length && (G.cash[id] ?? 0) < amount; i += 1) mortgageShare(G, id, i);
  const paid = Math.min(amount, G.cash[id] ?? 0);
  G.cash[id] = (G.cash[id] ?? 0) - paid;
  return paid;
};
