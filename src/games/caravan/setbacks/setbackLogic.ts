import { SETBACK_DISCARDS, tileKind, type SetbackId, type TileId, type TileKind } from '../constants';

const KIND_HIT: Readonly<Record<SetbackId, readonly TileKind[]>> = {
  rivalIntrigue: ['patron'],
  sandstorm: ['camel', 'route'],
  tremor: ['landmark'],
  banditRaid: ['craft'],
};

// Sandstorm has a fixed order; Tremor and Bandit Raid let the victim choose.
const FIXED_ORDER: Readonly<Record<SetbackId, boolean>> = {
  rivalIntrigue: true, sandstorm: true, tremor: false, banditRaid: false,
};

const victims = (setback: SetbackId, tableau: readonly TileId[]): TileId[] =>
  KIND_HIT[setback].flatMap((kind) => tableau.filter((t) => tileKind(t) === kind));

export type SetbackPlan =
  | { kind: 'auto'; discard: TileId[] }
  | { kind: 'choose'; options: TileId[]; count: number };

export const planSetback = (setback: SetbackId, tableau: readonly TileId[]): SetbackPlan => {
  const pool = victims(setback, tableau);
  const distinct = new Set(pool);
  if (FIXED_ORDER[setback] || pool.length <= SETBACK_DISCARDS || distinct.size === 1) {
    return { kind: 'auto', discard: pool.slice(0, SETBACK_DISCARDS) };
  }
  return { kind: 'choose', options: pool, count: SETBACK_DISCARDS };
};

/** A valid choice names exactly `count` tiles that the tableau holds among the options. */
export const isValidChoice = (plan: Extract<SetbackPlan, { kind: 'choose' }>, picked: readonly TileId[]): boolean => {
  if (picked.length !== plan.count) return false;
  const left = [...plan.options];
  return picked.every((t) => {
    const at = left.indexOf(t);
    if (at < 0) return false;
    left.splice(at, 1);
    return true;
  });
};

/** Removes one copy of each tile from the tableau, in place. */
export const discardTiles = (tableau: TileId[], tiles: readonly TileId[]): void => {
  for (const t of tiles) {
    const at = tableau.indexOf(t);
    if (at >= 0) tableau.splice(at, 1);
  }
};
