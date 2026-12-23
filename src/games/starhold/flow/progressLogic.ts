import type { SectorId } from '../constants';
import { stationSize } from '../sectors/sectorLogic';

export interface Progress {
  /** Sectors in the biggest station. */
  readonly leaderSectors: number;
  readonly goal: number;
  /** A station is finished: this is the last round. */
  readonly finalRound: boolean;
}

export const gameProgress = (
  players: Readonly<Record<string, { readonly station: readonly SectorId[] }>>,
  goal: number,
  completed: readonly string[],
): Progress => ({
  leaderSectors: Math.max(0, ...Object.values(players).map((p) => stationSize(p.station))),
  goal,
  finalRound: completed.length > 0,
});
