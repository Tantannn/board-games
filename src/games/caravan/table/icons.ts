import type { ScoreKey } from '../types';

/** Decorative icons (always aria-hidden next to a text label). */
export const SCORE_ICON = {
  brokers: '🤝', patrons: '👑', camels: '🐪', routes: '🧭', gold: '💰', craft: '🏺',
  landmarkVariety: '🏯', landmarkSets: '🕌', sealTotal: '🔏', floor: '⬇️',
} as const satisfies Record<ScoreKey, string>;

export const STAT_ICON = { bells: '🔔', seasons: '📅', seals: '🔏', score: '🏆' } as const;
