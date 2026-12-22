import { TILE_IDS, TILES, type TileId } from '../constants';

/** Every tile once per printed copy: 180 in total. */
export const buildBag = (): TileId[] =>
  TILE_IDS.flatMap((id) => Array<TileId>(TILES[id].copies).fill(id));
