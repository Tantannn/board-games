export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 6;

export const DISCS = ['bloom', 'thorn'] as const;
export type Disc = (typeof DISCS)[number];

export const BLOOMS_PER_PLAYER = 3;
export const THORNS_PER_PLAYER = 1;
export const POINTS_TO_WIN = 2;

export const DISC_GLYPH = { bloom: '🌸', thorn: '🌵' } as const satisfies Record<Disc, string>;
