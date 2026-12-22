import { COIN_STEP } from '../constants';
import type { Bundle, VendorType } from '../types';

export interface TradeDraft {
  to: string | null;
  give: Bundle;
  get: Bundle;
}

/** Draft target meaning "open to the whole table". */
export const OPEN = '*';

export const emptyBundle = (): Bundle => ({ stalls: [], vendors: [], coins: 0 });
export const emptyDraft = (): TradeDraft => ({ to: null, give: emptyBundle(), get: emptyBundle() });

export const toggleStall = (b: Bundle, i: number): Bundle => ({
  ...b,
  stalls: b.stalls.includes(i) ? b.stalls.filter((s) => s !== i) : [...b.stalls, i],
});

export const clampCoins = (n: number, max: number): number =>
  Number.isFinite(n) ? Math.min(Math.max(0, Math.round(n / COIN_STEP) * COIN_STEP), Math.max(0, max)) : 0;

export const addVendor = (b: Bundle, v: VendorType): Bundle => ({ ...b, vendors: [...b.vendors, v] });

export const removeVendor = (b: Bundle, v: VendorType): Bundle => {
  const at = b.vendors.indexOf(v);
  return at < 0 ? b : { ...b, vendors: b.vendors.filter((_, k) => k !== at) };
};
