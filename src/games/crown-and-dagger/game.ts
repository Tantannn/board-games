import type { Game } from 'boardgame.io';
import { ActivePlayers } from 'boardgame.io/core';
import { MAX_PLAYERS, MIN_PLAYERS } from './constants';
import { createGame } from './flow/flow';
import { crownMoves } from './moves/moves';
import { aliveIds } from './rules/ruleLogic';
import type { CrownResult, CrownState } from './types';
import { toView } from './view';

export const CrownAndDagger: Game<CrownState> = {
  name: 'crown-and-dagger',
  minPlayers: MIN_PLAYERS,
  maxPlayers: MAX_PLAYERS,

  setup: ({ ctx, random }) => createGame(ctx.playOrder, random),

  playerView: ({ G, playerID }) => toView(G, playerID ?? null) as unknown as CrownState,

  // Challenge and block windows are answered by many players at once.
  turn: { activePlayers: ActivePlayers.ALL },

  moves: crownMoves,

  endIf: ({ G }): CrownResult | undefined => {
    if (G.stage.kind !== 'over') return undefined;
    return {
      winners: aliveIds(G),
      scores: Object.fromEntries(G.order.map((id) => [id, aliveIds(G).includes(id) ? 1 : 0])),
    };
  },
};
