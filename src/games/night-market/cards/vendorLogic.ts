import { VENDOR_TYPES } from '../constants';
import type { VendorType } from '../types';

export interface VendorCount {
  readonly vendor: VendorType;
  readonly count: number;
}

// Grouped in VENDOR_TYPES order so the hand never reshuffles on screen.
export const countVendors = (vendors: readonly VendorType[]): VendorCount[] =>
  VENDOR_TYPES.map((vendor) => ({ vendor, count: vendors.filter((v) => v === vendor).length }))
    .filter((g) => g.count > 0);

/** `hand` minus one copy per entry of `used` (multiset difference). */
export const subtractVendors = (hand: readonly VendorType[], used: readonly VendorType[]): VendorType[] => {
  const left = [...hand];
  for (const v of used) {
    const at = left.indexOf(v);
    if (at >= 0) left.splice(at, 1);
  }
  return left;
};
