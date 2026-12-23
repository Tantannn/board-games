import type { Game } from 'boardgame.io';
import { ActivePlayers } from 'boardgame.io/core';
import { MAX_PLAYERS, MIN_PLAYERS, START_CREDITS } from './constants';
import { MEGASTRUCTURES } from './data/boards';
import { startEpoch } from './flow/turnFlow';
import { playMoves } from './moves/playMoves';
import { pickWinners, scoreAll } from './rules/scoreLogic';
import { parseSetup } from './setup/setupLogic';
import type { MegaResult, MegaState } from './types';
import { toView } from './view';

const record = <T,>(seats: readonly string[], make: () => T): Record<string, T> =>
  Object.fromEntries(seats.map((id) => [id, make()]));

export const SevenMegastructures: Game<MegaState> = {
  name: 'seven-megastructures',
  minPlayers: MIN_PLAYERS,
  maxPlayers: MAX_PLAYERS,

  setup: ({ ctx, random }, setupData?: unknown) => {
    const seats = [...ctx.playOrder];
    const numbers = random.Shuffle(MEGASTRUCTURES.map((m) => m.number));
    const G: MegaState = {
      epoch: 1,
      turn: 1,
      seats,
      side: parseSetup(setupData).side,
      board: Object.fromEntries(seats.map((id, i) => [id, numbers[i] ?? 1])),
      credits: record(seats, () => START_CREDITS),
      city: record(seats, () => []),
      stages: record(seats, () => 0),
      tucked: record(seats, () => []),
      hands: record(seats, () => []),
      choices: record(seats, () => null),
      discard: [],
      victory: record(seats, () => []),
      attrition: record(seats, () => 0),
      freeUsed: record(seats, () => false),
      reviving: [],
      phase: 'play',
      log: [],
    };
    startEpoch(G, 1, (xs) => random.Shuffle(xs));
    return G;
  },

  playerView: ({ G, playerID }) => toView(G, playerID ?? null) as unknown as MegaState,

  turn: { activePlayers: ActivePlayers.ALL },

  moves: { ...playMoves },

  endIf: ({ G }): MegaResult | undefined => {
    if (G.phase !== 'over') return undefined;
    const scores = scoreAll(G);
    return { winners: pickWinners(scores), scores };
  },
};
