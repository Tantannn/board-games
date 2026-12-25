import {
  CORE_ROLES, DEFAULT_DAY_MINUTES, EXTRA_ROLES, MAX_DAY_MINUTES, MIN_DAY_MINUTES, RECOMMENDED_ISLANDERS, ROLES, TIDE_SIZE,
  type ExtraRole, type Role,
} from '../constants';

export interface SetupOptions {
  readonly deck: 'recommended' | 'custom';
  /** Extra roles wanted in a custom deck; ones that do not fit the table size are left out at random. */
  readonly extras: readonly ExtraRole[];
  readonly dayMinutes: number;
}

export const DEFAULT_SETUP: SetupOptions = { deck: 'recommended', extras: [], dayMinutes: DEFAULT_DAY_MINUTES };

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;

// setupData comes from whoever created the room: parse, never trust.
export const parseSetup = (data: unknown): SetupOptions => {
  if (!isRecord(data)) return DEFAULT_SETUP;
  const { extras, dayMinutes } = data;
  return {
    deck: data.deck === 'custom' ? 'custom' : 'recommended',
    extras: Array.isArray(extras) ? EXTRA_ROLES.filter((r) => extras.includes(r)) : [],
    dayMinutes: typeof dayMinutes === 'number' && Number.isFinite(dayMinutes)
      ? Math.min(MAX_DAY_MINUTES, Math.max(MIN_DAY_MINUTES, Math.round(dayMinutes)))
      : DEFAULT_DAY_MINUTES,
  };
};

/** Players + 3 cards: the core roles, then extras in the given (already shuffled) order, then Islanders. */
export const buildDeck = (players: number, options: SetupOptions, shuffledExtras: readonly ExtraRole[]): Role[] => {
  const free = players + TIDE_SIZE - CORE_ROLES.length;
  const recommended = options.deck === 'recommended';
  let room = recommended ? Math.max(0, free - RECOMMENDED_ISLANDERS) : free;
  const picked: Role[] = [];
  for (const role of shuffledExtras) {
    if (!recommended && !options.extras.includes(role)) continue;
    // Bellringers only make sense as a pair.
    const copies = role === 'bellringer' ? 2 : 1;
    if (copies > room) continue;
    room -= copies;
    picked.push(...Array<Role>(copies).fill(role));
  }
  const islanders = Array<Role>(free - picked.length).fill('islander');
  return [...CORE_ROLES, ...picked, ...islanders].sort((a, b) => ROLES.indexOf(a) - ROLES.indexOf(b));
};
