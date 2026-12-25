export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 10;
/** Cards left face-down in the middle ("the tide"). */
export const TIDE_SIZE = 3;

export const ROLES = [
  'echo', 'wrecker', 'smuggler', 'bellringer', 'lamplighter', 'beachcomber',
  'fogcaller', 'drifter', 'watchkeeper', 'harpooner', 'captain', 'islander',
] as const;
export type Role = (typeof ROLES)[number];

/** Strict wake order. A role in the deck always gets its step, even when its card lies in the tide. */
export const WAKE_ORDER = [
  'echo', 'wrecker', 'smuggler', 'bellringer', 'lamplighter', 'beachcomber', 'fogcaller', 'drifter', 'watchkeeper',
] as const satisfies readonly Role[];
export type WakeRole = (typeof WAKE_ORDER)[number];

/**
 * Random length of each night step, in seconds (inclusive). It depends on the role only, never on who holds it
 * or whether they acted, so the clock cannot tell anyone that a card is in the tide.
 */
export const STEP_SEC = {
  echo: [24, 34],
  wrecker: [12, 20],
  smuggler: [7, 12],
  bellringer: [7, 12],
  lamplighter: [15, 24],
  beachcomber: [14, 22],
  fogcaller: [14, 22],
  drifter: [10, 18],
  watchkeeper: [7, 12],
} as const satisfies Record<WakeRole, readonly [number, number]>;

/** Always in the deck. */
export const CORE_ROLES = ['wrecker', 'wrecker', 'lamplighter', 'beachcomber', 'fogcaller'] as const satisfies readonly Role[];
export const EXTRA_ROLES = [
  'echo', 'smuggler', 'bellringer', 'drifter', 'watchkeeper', 'harpooner', 'captain',
] as const satisfies readonly Role[];
export type ExtraRole = (typeof EXTRA_ROLES)[number];
/** The recommended deck keeps this many Islanders before it adds extra roles. */
export const RECOMMENDED_ISLANDERS = 3;

export const MIN_DAY_MINUTES = 3;
export const MAX_DAY_MINUTES = 10;
export const DEFAULT_DAY_MINUTES = 5;
export const VOTE_SEC = 30;
/** Once someone has seen their card, the others get this long, so a player who left cannot block the night. */
export const PEEK_SEC = 60;
/** The server accepts "time's up" this early, to absorb clock drift. */
export const TIME_UP_SKEW_MS = 500;

/** A single vote never drowns anyone. */
export const MIN_VOTES_TO_DROWN = 2;

export const ROLE_GLYPH = {
  echo: '🐚', wrecker: '🔥', smuggler: '🛢️', bellringer: '🔔', lamplighter: '🔦', beachcomber: '🪝',
  fogcaller: '🌫️', drifter: '🛶', watchkeeper: '🔭', harpooner: '🔱', captain: '⚓', islander: '🏠',
} as const satisfies Record<Role, string>;
