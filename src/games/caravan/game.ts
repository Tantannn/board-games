import type { Game } from 'boardgame.io';
import { ActivePlayers } from 'boardgame.io/core';
import {
  MAX_PLAYERS, MIN_PLAYERS, SETUP_BY_PLAYERS, START_CENTER_SEAL, START_SCORE,
} from './constants';
import { buildBag } from './bag/bagLogic';
import { beginSeason } from './flow/flow';
import { auctionMoves } from './moves/auctionMoves';
import { turnMoves } from './moves/turnMoves';
import { pickWinners } from './scoring/scoringLogic';
import type { CaravanResult, CaravanState } from './types';
import { toView } from './view';

export const Caravan: Game<CaravanState> = {
  name: 'caravan',
  minPlayers: MIN_PLAYERS,
  maxPlayers: MAX_PLAYERS,

  setup: ({ ctx, random }) => {
    const seats = ctx.playOrder;
    const setup = SETUP_BY_PLAYERS[ctx.numPlayers];
    if (!setup) throw new Error(`unsupported player count ${ctx.numPlayers}`);
    const G: CaravanState = {
      season: 1,
      trackSize: setup.bells,
      bells: 0,
      bag: random.Shuffle(buildBag()),
      market: [],
      center: START_CENTER_SEAL,
      seals: Object.fromEntries(seats.map((id, i) => [id, { up: [...(setup.seals[i] ?? [])], down: [] }])),
      tableau: Object.fromEntries(seats.map((id) => [id, []])),
      score: Object.fromEntries(seats.map((id) => [id, START_SCORE])),
      stage: { kind: 'over' },
      reports: [],
      log: [],
    };
    beginSeason(G, seats);
    return G;
  },

  playerView: ({ G, playerID }) => toView(G, playerID ?? null) as unknown as CaravanState,

  turn: { activePlayers: ActivePlayers.ALL },

  moves: { ...turnMoves, ...auctionMoves },

  endIf: ({ G }): CaravanResult | undefined => {
    if (G.stage.kind !== 'over') return undefined;
    const ids = Object.keys(G.score);
    const contenders = ids.map((id) => ({
      id, score: G.score[id] ?? 0, topSeal: Math.max(0, ...(G.seals[id]?.up ?? []), ...(G.seals[id]?.down ?? [])),
    }));
    return { winners: pickWinners(contenders), scores: { ...G.score } };
  },
};
