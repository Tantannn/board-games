import type { Bundle, Stall, TradeOffer, VendorType } from '../types';
import { groupSizeAt, nightlyIncome } from './scoringLogic';

type Neighbours = readonly (readonly number[])[];

const incomeOf = (stalls: readonly Stall[], neighbours: Neighbours, owner: string): number =>
  nightlyIncome(stalls, neighbours)[owner] ?? 0;

/** Change in `owner`'s nightly income if `vendor` is opened on `plot` (a plot they own). */
export const placeIncomeDelta = (stalls: readonly Stall[], neighbours: Neighbours, plot: number, owner: string, vendor: VendorType): number => {
  const next = stalls.map((s, i) => (i === plot ? { owner, vendor } : s));
  return incomeOf(next, neighbours, owner) - incomeOf(stalls, neighbours, owner);
};

export interface Placement { readonly plot: number; readonly delta: number; readonly joins: number }

/** The empty plot of `owner` where `vendor` adds the most income (ties: lowest plot), or null if none is free. */
export const bestPlacement = (stalls: readonly Stall[], neighbours: Neighbours, owner: string, vendor: VendorType): Placement | null => {
  let best: Placement | null = null;
  stalls.forEach((s, plot) => {
    if (s.owner !== owner || s.vendor !== null) return;
    const delta = placeIncomeDelta(stalls, neighbours, plot, owner, vendor);
    if (best && delta <= best.delta) return;
    const next = stalls.map((x, i) => (i === plot ? { owner, vendor } : x));
    best = { plot, delta, joins: groupSizeAt(next, neighbours, plot) };
  });
  return best;
};

export interface OfferEffect {
  readonly coins: number;
  readonly vendors: number;
  readonly stalls: number;
  /** Change in my nightly income once the stalls (with the tiles on them) change hands. */
  readonly income: number;
}

/** What the offer does to `me`: if I sent it I receive `get` and hand over `give`; otherwise the reverse. */
export const offerEffect = (stalls: readonly Stall[], neighbours: Neighbours, me: string, offer: TradeOffer): OfferEffect => {
  const mine = offer.from === me;
  const gain: Bundle = mine ? offer.get : offer.give;
  const lose: Bundle = mine ? offer.give : offer.get;
  const other = (mine ? offer.to : offer.from) ?? '';
  const next = stalls.map((s, i) => {
    if (gain.stalls.includes(i)) return { ...s, owner: me };
    if (lose.stalls.includes(i)) return { ...s, owner: other };
    return s;
  });
  return {
    coins: gain.coins - lose.coins,
    vendors: gain.vendors.length - lose.vendors.length,
    stalls: gain.stalls.length - lose.stalls.length,
    income: incomeOf(next, neighbours, me) - incomeOf(stalls, neighbours, me),
  };
};

