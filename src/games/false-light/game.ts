import type { Game } from 'boardgame.io';
import { ActivePlayers } from 'boardgame.io/core';
import { MAX_PLAYERS, MIN_PLAYERS } from './constants';
import { createGame } from './flow/flow';
import { lightMoves } from './moves/moves';
import { parseSetup } from './setup/setupLogic';
import type { LightResult, LightState } from './types';
import { toView } from './view';

export const FalseLight: Game<LightState> = {
  name: 'false-light',
  minPlayers: MIN_PLAYERS,
  maxPlayers: MAX_PLAYERS,

  setup: ({ ctx, random }, setupData?: unknown) => createGame(ctx.playOrder, parseSetup(setupData), random),

  playerView: ({ G, playerID }) => toView(G, playerID ?? null) as unknown as LightState,

  // Everyone acts whenever they like; every move checks the stage itself.
  turn: { activePlayers: ActivePlayers.ALL },

  moves: lightMoves,

  endIf: ({ G }): LightResult | undefined => (G.stage.kind === 'over' ? { winners: G.stage.outcome.winners } : undefined),
};
