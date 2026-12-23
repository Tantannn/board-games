import { MARKET_MAX } from '../../constants';

/** Percent of the board image (4:3), measured from the artwork. */
export interface Point { readonly x: number; readonly y: number }

const TRACK_X = [10.9, 17.0, 23.1, 29.1, 35.1, 41.2, 47.3, 53.3, 59.3, 65.4] as const;
const TRACK_Y = 31.7;
export const TRACK_CELL = { w: 5.3, h: 7 } as const;
export const TRACK_CELLS = TRACK_X.length;

const SEASON_X = [76.2, 82.7, 89.2] as const;
export const SEASON_SIZE = 5.3;

const MARKET_X = [11.4, 22.4, 33.4, 44.4, 55.5, 66.5, 77.6, 88.6] as const;
const MARKET_Y = 54.8;
export const MARKET_SLOT = { w: 10, h: 13.4 } as const;
export const MARKET_SLOTS = MARKET_X.length;

export const CENTER_POINT: Point = { x: 29.9, y: 81.8 };
export const CENTER_SIZE = 13.4;

export const trackPoint = (i: number): Point => ({ x: TRACK_X[i] ?? 0, y: TRACK_Y });
export const seasonPoint = (season: number): Point => ({ x: SEASON_X[season - 1] ?? 0, y: TRACK_Y });
export const marketPoint = (i: number): Point => ({ x: MARKET_X[i] ?? 0, y: MARKET_Y });
