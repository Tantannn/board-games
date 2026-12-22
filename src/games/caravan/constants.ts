export type TileKind = 'bell' | 'broker' | 'patron' | 'camel' | 'route' | 'gold' | 'craft' | 'landmark' | 'setback';

interface TileDef { readonly kind: TileKind; readonly copies: number; readonly icon: string }

// 180 tiles. Keep in step with caravan_tiles_180.csv.
export const TILES = {
  bell: { kind: 'bell', copies: 30, icon: '🔔' },
  broker: { kind: 'broker', copies: 8, icon: '🤝' },
  patron: { kind: 'patron', copies: 25, icon: '👑' },
  camel: { kind: 'camel', copies: 12, icon: '🐪' },
  route: { kind: 'route', copies: 25, icon: '🧭' },
  gold: { kind: 'gold', copies: 5, icon: '💰' },
  silk: { kind: 'craft', copies: 5, icon: '🧵' },
  porcelain: { kind: 'craft', copies: 5, icon: '🏺' },
  spices: { kind: 'craft', copies: 5, icon: '🌶️' },
  glassware: { kind: 'craft', copies: 5, icon: '🍷' },
  calligraphy: { kind: 'craft', copies: 5, icon: '🖌️' },
  caravanserai: { kind: 'landmark', copies: 5, icon: '🛖' },
  minaret: { kind: 'landmark', copies: 5, icon: '🕌' },
  pagoda: { kind: 'landmark', copies: 5, icon: '🏯' },
  watchtower: { kind: 'landmark', copies: 5, icon: '🗼' },
  grandGate: { kind: 'landmark', copies: 5, icon: '⛩️' },
  spiceDome: { kind: 'landmark', copies: 5, icon: '🕍' },
  terracottaTomb: { kind: 'landmark', copies: 5, icon: '🗿' },
  observatory: { kind: 'landmark', copies: 5, icon: '🔭' },
  rivalIntrigue: { kind: 'setback', copies: 2, icon: '🗡️' },
  sandstorm: { kind: 'setback', copies: 2, icon: '🌪️' },
  tremor: { kind: 'setback', copies: 2, icon: '🌋' },
  banditRaid: { kind: 'setback', copies: 4, icon: '🏴‍☠️' },
} as const satisfies Record<string, TileDef>;

export type TileId = keyof typeof TILES;

export const TILE_IDS = Object.keys(TILES) as TileId[];
export const tileKind = (id: TileId): TileKind => TILES[id].kind;
export const idsOfKind = (kind: TileKind): TileId[] => TILE_IDS.filter((id) => tileKind(id) === kind);

export const CRAFT_IDS = idsOfKind('craft');
export const LANDMARK_IDS = idsOfKind('landmark');
export const SETBACK_IDS = idsOfKind('setback');
export type SetbackId = 'rivalIntrigue' | 'sandstorm' | 'tremor' | 'banditRaid';

export const isTileId = (x: unknown): x is TileId => typeof x === 'string' && x in TILES;
export const canTakeWithBroker = (id: TileId): boolean => !['setback', 'bell', 'broker'].includes(tileKind(id));
export const isSetback = (id: TileId): id is SetbackId => tileKind(id) === 'setback';

export const SEASONS = 3;
export const START_SCORE = 10;
export const MARKET_MAX = 8;
export const SETBACK_DISCARDS = 2;

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 5;

interface PlayerCountSetup {
  readonly bells: number;
  readonly seals: readonly (readonly number[])[];
}

// Seal values dealt per seat; seal 1 always starts in the Bazaar Center.
export const SETUP_BY_PLAYERS: Readonly<Record<number, PlayerCountSetup>> = {
  2: { bells: 6, seals: [[2, 5, 6, 9], [3, 4, 7, 8]] },
  3: { bells: 8, seals: [[2, 5, 8, 13], [3, 6, 9, 12], [4, 7, 10, 11]] },
  4: { bells: 9, seals: [[2, 6, 13], [3, 7, 12], [4, 8, 11], [5, 9, 10]] },
  5: { bells: 10, seals: [[2, 7, 16], [3, 8, 15], [4, 9, 14], [5, 10, 13], [6, 11, 12]] },
};
export const START_CENTER_SEAL = 1;

export const PATRON_MOST = 5;
export const PATRON_FEWEST = -2;
export const BROKER_POINTS = 2;
export const CAMEL_POINTS = 1;
export const ROUTE_POINTS = 1;
export const GOLD_POINTS = 3;
export const SEAL_HIGHEST = 5;
export const SEAL_LOWEST = -5;

// Distinct craft types -> points.
export const CRAFT_POINTS: readonly number[] = [-5, 0, 0, 5, 10, 15];
// Distinct landmark types -> points (1-6: one per type).
export const LANDMARK_VARIETY_POINTS: readonly number[] = [0, 1, 2, 3, 4, 5, 6, 10, 15];
// Identical landmark copies -> bonus (3, 4, 5 copies).
export const LANDMARK_SET_POINTS: Readonly<Record<number, number>> = { 3: 5, 4: 10, 5: 15 };
