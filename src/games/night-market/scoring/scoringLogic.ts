import { COMPLETE_RATE, GRID_COLS, GRID_ROWS, PARTIAL_RATE, VENDOR_TARGET } from '../constants';
import type { Stall, VendorType } from '../types';

export interface VendorGroup {
  owner: string;
  vendor: VendorType;
  size: number;
}

export const groupIncome = (size: number, target: number): number => {
  const fullSets = Math.floor(size / target);
  return fullSets * target * COMPLETE_RATE + (size % target) * PARTIAL_RATE;
};

const neighbours = (i: number): number[] => {
  const r = Math.floor(i / GRID_COLS);
  const c = i % GRID_COLS;
  const out: number[] = [];
  if (r > 0) out.push(i - GRID_COLS);
  if (r < GRID_ROWS - 1) out.push(i + GRID_COLS);
  if (c > 0) out.push(i - 1);
  if (c < GRID_COLS - 1) out.push(i + 1);
  return out;
};

// Groups = orthogonally connected stalls with the same owner and vendor type.
export const findGroups = (stalls: readonly Stall[]): VendorGroup[] => {
  const seen = new Set<number>();
  const groups: VendorGroup[] = [];
  stalls.forEach((start, i) => {
    if (seen.has(i) || !start.owner || !start.vendor) return;
    const stack = [i];
    seen.add(i);
    let size = 0;
    for (let cur = stack.pop(); cur !== undefined; cur = stack.pop()) {
      size++;
      for (const n of neighbours(cur)) {
        const s = stalls[n];
        if (seen.has(n) || !s || s.owner !== start.owner || s.vendor !== start.vendor) continue;
        seen.add(n);
        stack.push(n);
      }
    }
    groups.push({ owner: start.owner, vendor: start.vendor, size });
  });
  return groups;
};

export const nightlyIncome = (stalls: readonly Stall[]): Record<string, number> => {
  const income: Record<string, number> = {};
  for (const g of findGroups(stalls)) {
    income[g.owner] = (income[g.owner] ?? 0) + groupIncome(g.size, VENDOR_TARGET[g.vendor]);
  }
  return income;
};
