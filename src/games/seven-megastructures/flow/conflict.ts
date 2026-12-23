import { VICTORY_VALUE } from '../constants';
import { neighborsOf } from '../rules/cardLogic';
import { fleetOf } from '../rules/cityLogic';
import type { MegaState } from '../types';

/** End of Epoch: each player fights both neighbors; higher Fleet wins a Victory token, lower takes Attrition. */
export const resolveConflicts = (G: MegaState): void => {
  const value = VICTORY_VALUE[G.epoch - 1] ?? 0;
  G.seats.forEach((player) => {
    const { left, right } = neighborsOf(G.seats, player);
    const mine = fleetOf(G, player);
    [left, right].forEach((other) => {
      const theirs = fleetOf(G, other);
      if (mine === theirs) return;
      if (mine > theirs) {
        (G.victory[player] ??= []).push(value);
        G.log.push({ kind: 'conflict', player, against: other, result: 'win', value });
      } else {
        G.attrition[player] = (G.attrition[player] ?? 0) + 1;
        G.log.push({ kind: 'conflict', player, against: other, result: 'lose', value: 1 });
      }
    });
  });
};
