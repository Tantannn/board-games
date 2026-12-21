import { VENDOR_TYPES } from '../constants';
import type { Bundle, NightMarketState, VendorType } from '../types';

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;

export const isVendorType = (v: unknown): v is VendorType =>
  typeof v === 'string' && (VENDOR_TYPES as readonly string[]).includes(v);

// Move args come from clients over the network: check shape before use.
export const isBundle = (v: unknown): v is Bundle =>
  isRecord(v) &&
  Array.isArray(v.stalls) && v.stalls.every(Number.isInteger) &&
  Array.isArray(v.vendors) && v.vendors.every(isVendorType) &&
  Number.isInteger(v.coins);

export const isEmptyBundle = (b: Bundle): boolean =>
  b.stalls.length === 0 && b.vendors.length === 0 && b.coins === 0;

export const holds = (G: NightMarketState, pid: string, b: Bundle): boolean => {
  const player = G.players[pid];
  if (!player || !Number.isInteger(b.coins) || b.coins < 0 || b.coins > player.coins) return false;
  if (new Set(b.stalls).size !== b.stalls.length) return false;
  const stallsOk = b.stalls.every((i) => {
    const s = G.stalls[i];
    return s !== undefined && s.owner === pid && s.vendor === null;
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
