import type { CargoId } from '../constants';

/** Decorative icons (always aria-hidden next to a text label). */
export const CARGO_ICON = { brass: '⚙️', amber: '🛢️', silk: '🧵', aether: '✨' } as const satisfies Record<CargoId, string>;

export const STAT_ICON = {
  cash: '🪙', shares: '📈', mortgage: '🏦', worth: '💰', admiral: '🧭', agents: '🧑‍✈️', run: '🚀', leader: '👑',
} as const;
