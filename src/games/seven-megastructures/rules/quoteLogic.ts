import { RESOURCE_IDS, type ResourceId } from '../constants';
import type { Action, Cost } from '../types';
import { cardOf, hasModule, neighborsOf, nextStage, builtStages, type PublicTable } from './cardLogic';
import { supplyOf, tradePrice, type Supply } from './cityLogic';

export type Plan = readonly [number, number];

export type Quote =
  | { readonly ok: false; readonly reason: 'duplicate' | 'noStage' | 'noFree' | 'cannotPay' }
  | { readonly ok: true; readonly fee: number; readonly plans: readonly Plan[] };

const copySupply = (s: Supply): Supply => ({ fixed: { ...s.fixed }, flex: s.flex.map((f) => [...f]) });

/** Cheapest ways to cover `cost.resources`: every distinct [left, right] payment with the minimum total. */
export const tradePlans = (table: PublicTable, player: string, cost: Cost): Plan[] => {
  const own = supplyOf(table, player, false);
  const { left, right } = neighborsOf(table.seats, player);
  const sides = [
    { supply: copySupply(supplyOf(table, left, true)), side: 'left' as const },
    { supply: copySupply(supplyOf(table, right, true)), side: 'right' as const },
  ];

  const units: ResourceId[] = [];
  RESOURCE_IDS.forEach((r) => {
    const missing = (cost.resources[r] ?? 0) - (own.fixed[r] ?? 0);
    for (let i = 0; i < missing; i += 1) units.push(r);
  });

  const usedOwn = own.flex.map(() => false);
  const usedSide = sides.map(({ supply }) => supply.flex.map(() => false));
  let best = Infinity;
  let found = new Set<string>();

  const record = (l: number, r: number) => {
    if (l + r < best) { best = l + r; found = new Set(); }
    if (l + r === best) found.add(`${l},${r}`);
  };

  const visit = (i: number, paid: [number, number]): void => {
    if (paid[0] + paid[1] > best) return;
    const unit = units[i];
    if (unit === undefined) { record(paid[0], paid[1]); return; }

    const seen = new Set<string>();
    own.flex.forEach((options, k) => {
      const key = options.join();
      if (usedOwn[k] || seen.has(key) || !options.includes(unit)) return;
      seen.add(key);
      usedOwn[k] = true;
      visit(i + 1, paid);
      usedOwn[k] = false;
    });

    sides.forEach(({ supply, side }, s) => {
      const price = tradePrice(table, player, side, unit);
      const next = (): [number, number] => (s === 0 ? [paid[0] + price, paid[1]] : [paid[0], paid[1] + price]);
      if ((supply.fixed[unit] ?? 0) > 0) {
        supply.fixed[unit] = (supply.fixed[unit] ?? 0) - 1;
        visit(i + 1, next());
        supply.fixed[unit] = (supply.fixed[unit] ?? 0) + 1;
      }
      const seenFlex = new Set<string>();
      supply.flex.forEach((options, k) => {
        const key = options.join();
        if (usedSide[s]?.[k] === true || seenFlex.has(key) || !options.includes(unit)) return;
        seenFlex.add(key);
        (usedSide[s] as boolean[])[k] = true;
        visit(i + 1, next());
        (usedSide[s] as boolean[])[k] = false;
      });
    });
  };

  visit(0, [0, 0]);
  return [...found].map((k) => k.split(',').map(Number) as unknown as Plan).sort((a, b) => a[0] - b[0]);
};

const paying = (table: PublicTable, player: string, cost: Cost): Quote => {
  const have = table.credits[player] ?? 0;
  const plans = tradePlans(table, player, cost).filter(([l, r]) => l + r + cost.credits <= have);
  return plans.length > 0 ? { ok: true, fee: cost.credits, plans } : { ok: false, reason: 'cannotPay' };
};

const FREE: Quote = { ok: true, fee: 0, plans: [[0, 0]] };

/** Can `player` take `action` with this card, and at what price? Pure; runs on server and client. */
export const quoteFor = (table: PublicTable, player: string, card: string, action: Action): Quote => {
  const def = cardOf(card);
  switch (action) {
    case 'scrap':
      return FREE;
    case 'stage': {
      const stage = nextStage(table, player);
      return stage ? paying(table, player, stage.cost) : { ok: false, reason: 'noStage' };
    }
    case 'free': {
      const usable = builtStages(table, player).some(({ effect }) => effect.freePerEpoch === true);
      if (!usable || table.freeUsed[player] === true) return { ok: false, reason: 'noFree' };
      return hasModule(table, player, def.name) ? { ok: false, reason: 'duplicate' } : FREE;
    }
    case 'build': {
      if (hasModule(table, player, def.name)) return { ok: false, reason: 'duplicate' };
      const chained = def.chainFrom.some((name) => hasModule(table, player, name));
      return chained ? FREE : paying(table, player, def.cost);
    }
  }
};
