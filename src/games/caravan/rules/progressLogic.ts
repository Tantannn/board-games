import { SEASONS } from '../constants';

export interface Progress {
  /** Bells still to be drawn before this Season's track is full. */
  readonly bellsLeft: number;
  /** Whole Seasons that follow the current one. */
  readonly seasonsAfter: number;
}

/**
 * A Season can also end early (no faceup Seal), so the Bell count is the latest
 * possible end; the number of Seasons after this one is exact.
 */
export const progressOf = (season: number, bells: number, trackSize: number): Progress => ({
  bellsLeft: Math.max(0, trackSize - bells),
  seasonsAfter: Math.max(0, SEASONS - season),
});
