import type { Game } from 'boardgame.io';
import { ActivePlayers } from 'boardgame.io/core';
import { MAX_PLAYERS, MIN_PLAYERS } from './constants';
import { createGame, gameWinners } from './flow/round';
import { sealedMoves } from './moves/moves';
import { parseEdition } from './rules/deckLogic';
import type { SealedResult, SealedState } from './types';
import { toView } from './view';

export const SealedLetters: Game<SealedState> = {
  name: 'sealed-letters',
  minPlayers: MIN_PLAYERS,
  maxPlayers: MAX_PLAYERS,

  setup: ({ ctx, random }, setupData?: unknown) =>
    createGame(ctx.playOrder, parseEdition(setupData, ctx.numPlayers), random),

  playerView: ({ G, playerID }) => toView(G, playerID ?? null) as unknown as SealedState,

  // Anyone may press "next round"; the other moves check the stage and actor themselves.
  turn: { activePlayers: ActivePlayers.ALL },

  moves: sealedMoves,

  endIf: ({ G }): SealedResult | undefined => (G.stage.kind === 'over'
    ? { winners: gameWinners(G), scores: { ...G.tokens } }
    : undefined),
};
