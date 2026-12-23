import type { ResourceId } from '../constants';

/** Decorative icons (always aria-hidden next to a text label). */
export const RESOURCE_ICON = {
  carbon: '⚫', titanium: '🔩', silicon: '💎', plasma: '🔥', optics: '🔭', data: '💾', nanoweave: '🧵',
} as const satisfies Record<ResourceId, string>;

export const SCORE_ICON = {
  conflict: '⚔️', treasury: '🪙', stages: '🏗️', civic: '🏛️', logistics: '🚚', syndicate: '🤝', research: '🔬',
} as const;

export const STAT_ICON = { credits: '🪙', fleet: '🚀', stages: '🏗️', victory: '🏆', attrition: '💥' } as const;
