import { HAND_SIZE } from '../constants';

const EPOCHS = 3;

/** Turns still to play, counting the current one, until the final scoring. A 7th-card stage adds a turn to every Epoch. */
export const turnsLeft = (epoch: number, turn: number, seventh: boolean): number => {
  const perEpoch = seventh ? HAND_SIZE : HAND_SIZE - 1;
  return (EPOCHS - epoch) * perEpoch + (perEpoch - turn + 1);
};
