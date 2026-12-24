import type { Game } from 'boardgame.io';
import { ActivePlayers } from 'boardgame.io/core';
import { MAX_PLAYERS, MIN_PLAYERS } from './constants';
import { createGame } from './flow/flow';
import { bloomMoves } from './moves/moves';
import type { BloomResult, BloomState } from './types';
import { toView } from './view';

export const BloomAndThorn: Game<BloomState> = {
  name: 'bloom-and-thorn',
  minPlayers: MIN_PLAYERS,
  maxPlayers: MAX_PLAYERS,

  setup: ({ ctx, random }) => createGame(ctx.playOrder, random),

  playerView: ({ G, playerID }) => toView(G, playerID ?? null) as unknown as BloomState,

  // First discs are laid at the same time; every move checks the stage itself.
  turn: { activePlayers: ActivePlayers.ALL },

  moves: bloomMoves,

  endIf: ({ G }): BloomResult | undefined => {
    if (G.stage.kind !== 'over') return undefined;
    const winner = G.stage.winner;
    return { winners: [winner], scores: Object.fromEntries(G.order.map((id) => [id, G.gardeners[id]?.points ?? 0])) };
  },
};
