export const FILTERS = ['all', '2', '3-5', '6+'] as const;
export type GameFilter = (typeof FILTERS)[number];

interface PlayerRange {
  readonly minPlayers: number;
  readonly maxPlayers: number;
}

/** A game matches when its seat range overlaps the filter's range. */
export const matchesFilter = (game: PlayerRange, filter: GameFilter): boolean => {
  switch (filter) {
    case 'all': return true;
    case '2': return game.minPlayers <= 2 && game.maxPlayers >= 2;
    case '3-5': return game.minPlayers <= 5 && game.maxPlayers >= 3;
    case '6+': return game.maxPlayers >= 6;
  }
};
