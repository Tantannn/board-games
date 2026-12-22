import { COMPLETE_PAYOUT, INCOMPLETE_PAYOUT, VENDOR_TARGET } from '../constants';
import type { Stall, VendorType } from '../types';

export interface VendorGroup {
  owner: string;
  vendor: VendorType;
  size: number;
}

/** A scored chain: what is left of a group after the max-size split. */
export interface Chain { readonly size: number; readonly complete: boolean; readonly pay: number }

export const chainPay = (size: number, max: number): number =>
  size === max ? (COMPLETE_PAYOUT[size] ?? 0) : (INCOMPLETE_PAYOUT[size] ?? 0);

/** A group above the max size splits into Complete chains of max size plus one remainder chain. */
export const splitGroup = (size: number, max: number): Chain[] => {
  const chains: Chain[] = [];
  let left = size;
  while (left > 0) {
    const part = Math.min(left, max);
    chains.push({ size: part, complete: part === max, pay: chainPay(part, max) });
    left -= part;
  }
  return chains;
};

export const groupIncome = (size: number, max: number): number =>
  splitGroup(size, max).reduce((sum, c) => sum + c.pay, 0);

type Neighbours = readonly (readonly number[])[];

// Groups = connected plots (per `neighbours`) with the same owner and stall type.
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

/** Size of the same-owner, same-type group that plot `at` belongs to (0 if it has no stall). */
export const groupSizeAt = (stalls: readonly Stall[], neighbours: Neighbours, at: number): number => {
  const start = stalls[at];
  if (!start?.owner || !start.vendor) return 0;
  const seen = new Set<number>([at]);
  const stack = [at];
  for (let cur = stack.pop(); cur !== undefined; cur = stack.pop()) {
    for (const n of neighbours[cur] ?? []) {
      const s = stalls[n];
      if (seen.has(n) || !s || s.owner !== start.owner || s.vendor !== start.vendor) continue;
      seen.add(n);
      stack.push(n);
    }
  }
  return seen.size;
};

/** One owner's chains after the max-size split, biggest payers first. */
export const chainsOf = (stalls: readonly Stall[], neighbours: Neighbours, owner: string) =>
  findGroups(stalls, neighbours)
    .filter((g) => g.owner === owner)
    .flatMap((g) => splitGroup(g.size, VENDOR_TARGET[g.vendor]).map((c) => ({ vendor: g.vendor, max: VENDOR_TARGET[g.vendor], ...c })))
    .sort((a, b) => b.pay - a.pay);
