import { DISCOUNT_PRICE, TRADE_PRICE, isRaw, type ResourceId, type Side } from '../constants';
import type { CardColor } from '../types';
import { builtStages, cityCards, megastructureOf, neighborsOf, type PublicTable } from './cardLogic';

/** Producing a resource is permanent; `flex` entries each give one of several. */
export interface Supply {
  fixed: Partial<Record<ResourceId, number>>;
  flex: ResourceId[][];
}

export const emptySupply = (): Supply => ({ fixed: {}, flex: [] });

/** Everything a player produces. `tradeableOnly` is what neighbors may buy. */
export const supplyOf = (table: PublicTable, player: string, tradeableOnly: boolean): Supply => {
  const supply = emptySupply();
  const add = (options: readonly ResourceId[], amount: number) => {
    const [only] = options;
    if (options.length === 1 && only !== undefined) {
      supply.fixed[only] = (supply.fixed[only] ?? 0) + amount;
      return;
    }
    for (let i = 0; i < amount; i += 1) supply.flex.push([...options]);
  };
  add([megastructureOf(table, player).start], 1);
  cityCards(table, player).forEach(({ effect }) => {
    if (effect.kind === 'produce' && (effect.tradeable || !tradeableOnly)) add(effect.options, effect.amount);
  });
  if (!tradeableOnly) {
    builtStages(table, player).forEach(({ effect }) => {
      if (effect.wild === 'raw') add(['carbon', 'titanium', 'silicon', 'plasma'], 1);
      if (effect.wild === 'refined') add(['optics', 'data', 'nanoweave'], 1);
    });
  }
  return supply;
};

/** Credits per unit a player pays the neighbor on `side` for a resource. */
export const tradePrice = (table: PublicTable, player: string, side: Side, resource: ResourceId): number => {
  const group = isRaw(resource) ? 'raw' : 'refined';
  const byCard = cityCards(table, player).some(({ effect }) =>
    effect.kind === 'discount' && effect.group === group && effect.sides.includes(side));
  const byStage = group === 'raw' && builtStages(table, player).some(({ effect }) => effect.rawDiscount === true);
  return byCard || byStage ? DISCOUNT_PRICE : TRADE_PRICE;
};

export const fleetOf = (table: PublicTable, player: string): number =>
  cityCards(table, player).reduce((n, { effect }) => n + (effect.kind === 'fleet' ? effect.n : 0), 0)
  + builtStages(table, player).reduce((n, { effect }) => n + (effect.fleet ?? 0), 0);

export const colorCount = (table: PublicTable, player: string, color: CardColor): number =>
  cityCards(table, player).filter((c) => c.color === color).length;

export const neighborIds = (table: PublicTable, player: string): string[] => {
  const { left, right } = neighborsOf(table.seats, player);
  return left === right ? [left] : [left, right];
};
