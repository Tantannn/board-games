import { NIGHTS } from '../constants';

/** Nights still to play after the current one (0 on the last night). */
export const nightsLeft = (night: number): number => Math.max(0, NIGHTS - Math.min(night, NIGHTS));
