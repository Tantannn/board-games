import { COIN_STEP, VENDOR_TYPES } from '../../constants';
import type { Bundle, DealLeg, NightMarketState, VendorType } from '../../types';

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;

export const isVendorType = (v: unknown): v is VendorType =>
  typeof v === 'string' && (VENDOR_TYPES as readonly string[]).includes(v);

// Move args come from clients over the network: check shape before use.
export const isBundle = (v: unknown): v is Bundle =>
  isRecord(v) &&
  Array.isArray(v.stalls) && v.stalls.every(Number.isInteger) &&
  Array.isArray(v.vendors) && v.vendors.every(isVendorType) &&
  typeof v.coins === 'number' && Number.isInteger(v.coins) && v.coins >= 0 && v.coins % COIN_STEP === 0;

export const isEmptyBundle = (b: Bundle): boolean =>
  b.stalls.length === 0 && b.vendors.length === 0 && b.coins === 0;

/** Plots and tiles only: public facts, safe to check for a player whose coins must stay secret. */
export const holdsAssets = (G: NightMarketState, pid: string, b: Bundle): boolean => {
  const player = G.players[pid];
  if (!player || new Set(b.stalls).size !== b.stalls.length) return false;
  const stallsOk = b.stalls.every((i) => {
    const s = G.stalls[i];
    return s !== undefined && s.owner === pid;
  });
  const hand = [...player.vendors];
  const vendorsOk = b.vendors.every((v) => {
    const at = hand.indexOf(v);
    if (at < 0) return false;
    hand.splice(at, 1);
    return true;
  });
  return stallsOk && vendorsOk;
};

export const holds = (G: NightMarketState, pid: string, b: Bundle): boolean =>
  holdsAssets(G, pid, b) && Number.isInteger(b.coins) && b.coins >= 0 && b.coins <= (G.players[pid]?.coins ?? 0);

/** Everything one player gives across several legs, as a single bundle (for the holds check). */
export const mergeBundles = (bundles: readonly Bundle[]): Bundle => ({
  stalls: bundles.flatMap((b) => b.stalls),
  vendors: bundles.flatMap((b) => b.vendors),
  coins: bundles.reduce((n, b) => n + b.coins, 0),
});

const isLeg = (v: unknown): v is DealLeg =>
  isRecord(v) && typeof v.from === 'string' && typeof v.to === 'string' && isBundle(v.give);

export const isLegList = (v: unknown): v is DealLeg[] => Array.isArray(v) && v.length > 0 && v.length <= 12 && v.every(isLeg);

export const dealParticipants = (legs: readonly DealLeg[]): string[] => [...new Set(legs.flatMap((l) => [l.from, l.to]))];

/** Everything `id` gives in the deal. */
export const givenBy = (legs: readonly DealLeg[], id: string): Bundle =>
  mergeBundles(legs.filter((l) => l.from === id).map((l) => l.give));

/** Can every giver cover all their legs at once? Coins are checked only for `agreed` players: a refusal would reveal a stash. */
export const dealHolds = (G: NightMarketState, legs: readonly DealLeg[], agreed: readonly string[]): boolean =>
  [...new Set(legs.map((l) => l.from))].every((id) => (agreed.includes(id) ? holds : holdsAssets)(G, id, givenBy(legs, id)));

// Caller must check holds() first.
export const transfer = (G: NightMarketState, from: string, to: string, b: Bundle): void => {
  const src = G.players[from];
  const dst = G.players[to];
  if (!src || !dst) return;
  for (const i of b.stalls) {
    const s = G.stalls[i];
    if (s) s.owner = to;
  }
  for (const v of b.vendors) {
    src.vendors.splice(src.vendors.indexOf(v), 1);
    dst.vendors.push(v);
  }
  src.coins -= b.coins;
  dst.coins += b.coins;
};
