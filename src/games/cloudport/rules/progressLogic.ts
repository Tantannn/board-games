import { CARGO_IDS, TRACK, type CargoId } from '../constants';

export interface Progress {
  /** Fewest further Sky-Runs after this one; the game ends when any cargo reaches the top of the track. */
  readonly runsAtLeast: number;
  readonly leader: CargoId;
  /** 0..1 of the way the leading cargo is up the Sky-Exchange. */
  readonly fraction: number;
}

const TOP = TRACK.length - 1;

export const progressOf = (track: Readonly<Record<CargoId, number>>): Progress => {
  const leader = CARGO_IDS.reduce((best, c) => (track[c] > track[best] ? c : best), CARGO_IDS[0]);
  const step = track[leader];
  return { runsAtLeast: Math.max(0, TOP - step), leader, fraction: step / TOP };
};
