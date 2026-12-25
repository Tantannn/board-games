export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 6;
export const CLASSIC_MAX_PLAYERS = 4;

export const CARD_IDS = ['spy', 'guard', 'priest', 'baron', 'handmaid', 'prince', 'chancellor', 'king', 'countess', 'princess'] as const;
export type CardId = (typeof CARD_IDS)[number];

const FULL_VALUES = {
  spy: 0, guard: 1, priest: 2, baron: 3, handmaid: 4, prince: 5, chancellor: 6, king: 7, countess: 8, princess: 9,
} as const satisfies Record<CardId, number>;

export const FULL_COUNTS = {
  spy: 2, guard: 6, priest: 2, baron: 2, handmaid: 2, prince: 2, chancellor: 2, king: 1, countess: 1, princess: 1,
} as const satisfies Record<CardId, number>;

/** 16-card deck: the full deck minus 2 Spies, 2 Chancellors and 1 Guard. */
export const CLASSIC_COUNTS = { ...FULL_COUNTS, spy: 0, chancellor: 0, guard: 5 } as const satisfies Record<CardId, number>;

export const EDITIONS = ['full', 'classic'] as const;
export type Edition = (typeof EDITIONS)[number];

/** The number on each card: Baron, showdown and the classic tie-break sum all use it. */
export const VALUES = {
  full: FULL_VALUES,
  classic: { ...FULL_VALUES, king: 6, countess: 7, princess: 8 },
} as const satisfies Record<Edition, Record<CardId, number>>;

export const TOKENS_TO_WIN = {
  full: { 2: 6, 3: 5, 4: 4, 5: 3, 6: 3 },
  classic: { 2: 7, 3: 5, 4: 4 },
} as const satisfies Record<Edition, Readonly<Record<number, number>>>;

export const FACEUP_IN_DUEL = 3;

/** Cards whose effect needs a chosen opponent. */
export const NEEDS_OPPONENT = ['guard', 'priest', 'baron', 'king'] as const satisfies readonly CardId[];

export const CARD_GLYPH = {
  spy: '🕵️', guard: '🛡️', priest: '🕊️', baron: '⚖️', handmaid: '🌹',
  prince: '🎭', chancellor: '📜', king: '👑', countess: '💍', princess: '💌',
} as const satisfies Record<CardId, string>;
