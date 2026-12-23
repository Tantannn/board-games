import type { Game } from 'boardgame.io';
import { ActivePlayers } from 'boardgame.io/core';
import { CARDS } from './rules/cards';
import { MAX_PLAYERS, MIN_PLAYERS, START_CASH } from './constants';
import { startConclave } from './flow/turnFlow';
import { bidMoves } from './moves/bidMoves';
import { playMoves } from './moves/playMoves';
import { emptyRow } from './rules/valuationLogic';
import type { ReliquaryResult, ReliquaryState } from './types';
import { toView } from './view';

export const Reliquary: Game<ReliquaryState> = {
  name: 'reliquary',
  minPlayers: MIN_PLAYERS,
  maxPlayers: MAX_PLAYERS,

  setup: ({ ctx, random }) => {
    const seats = ctx.playOrder;
    const G: ReliquaryState = {
      conclave: 1,
      deck: random.Shuffle(CARDS.map((_, i) => i)),
      hands: Object.fromEntries(seats.map((id) => [id, []])),
      cash: Object.fromEntries(seats.map((id) => [id, START_CASH])),
      won: Object.fromEntries(seats.map((id) => [id, []])),
      played: emptyRow(),
      board: [],
      sealedBids: {},
      stage: { kind: 'over' },
      log: [],
    };
    startConclave(G, seats, seats[random.Die(seats.length) - 1] ?? '0');
    return G;
  },

  playerView: ({ G, playerID }) => toView(G, playerID ?? null) as unknown as ReliquaryState,

  turn: { activePlayers: ActivePlayers.ALL },

  moves: { ...playMoves, ...bidMoves },

  endIf: ({ G }): ReliquaryResult | undefined => {
    if (G.stage.kind !== 'over') return undefined;
    const best = Math.max(...Object.values(G.cash));
    return { winners: Object.keys(G.cash).filter((id) => G.cash[id] === best), scores: { ...G.cash } };
  },
};
