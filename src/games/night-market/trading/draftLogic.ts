import type { Bundle, VendorType } from '../types';

export interface TradeDraft {
  to: string | null;
  give: Bundle;
  get: Bundle;
}

export const emptyBundle = (): Bundle => ({ stalls: [], vendors: [], coins: 0 });
export const emptyDraft = (): TradeDraft => ({ to: null, give: emptyBundle(), get: emptyBundle() });

export const toggleStall = (b: Bundle, i: number): Bundle => ({
  ...b,
  stalls: b.stalls.includes(i) ? b.stalls.filter((s) => s !== i) : [...b.stalls, i],
});

export const COIN_STEP = 100;

export const clampCoins = (n: number, max: number): number =>
  Number.isFinite(n) ? Math.min(Math.max(0, Math.round(n)), Math.max(0, max)) : 0;

export const addVendor = (b: Bundle, v: VendorType): Bundle => ({ ...b, vendors: [...b.vendors, v] });

export const removeVendorAt = (b: Bundle, at: number): Bundle => ({
  ...b,
  vendors: b.vendors.filter((_, k) => k !== at),
});
