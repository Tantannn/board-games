import { COMPLETE_RATE, PARTIAL_RATE, VENDOR_TARGET } from '../constants';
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

type Neighbours = readonly (readonly number[])[];

// Groups = connected stalls (per `neighbours`) with the same owner and vendor type.
export const findGroups = (stalls: readonly Stall[], neighbours: Neighbours): VendorGroup[] => {
  const seen = new Set<number>();
  const groups: VendorGroup[] = [];
  stalls.forEach((start, i) => {
    if (seen.has(i) || !start.owner || !start.vendor) return;
    const stack = [i];
    seen.add(i);
    let size = 0;
    for (let cur = stack.pop(); cur !== undefined; cur = stack.pop()) {
      size++;
      for (const n of neighbours[cur] ?? []) {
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

export const nightlyIncome = (stalls: readonly Stall[], neighbours: Neighbours): Record<string, number> => {
  const income: Record<string, number> = {};
  for (const g of findGroups(stalls, neighbours)) {
    income[g.owner] = (income[g.owner] ?? 0) + groupIncome(g.size, VENDOR_TARGET[g.vendor]);
  }
  return income;
};
