import { HAND_SIZE } from '../constants';

const EPOCHS = 3;
const TURNS_PER_EPOCH = HAND_SIZE - 1;

/** Turns still to play, counting the current one, until the final scoring. */
export const turnsLeft = (epoch: number, turn: number): number =>
  (EPOCHS - epoch) * TURNS_PER_EPOCH + (TURNS_PER_EPOCH - turn + 1);
