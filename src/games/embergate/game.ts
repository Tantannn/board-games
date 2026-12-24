import type { Game } from 'boardgame.io';
import { ActivePlayers } from 'boardgame.io/core';
import { MAX_PLAYERS, MIN_PLAYERS } from './constants';
import { createGame } from './flow/setup';
import { actMoves } from './moves/actMoves';
import { playMoves } from './moves/playMoves';
import type { EmbergateResult, EmbergateState } from './types';
import { toView } from './view';

export const Embergate: Game<EmbergateState> = {
  name: 'embergate',
  minPlayers: MIN_PLAYERS,
  maxPlayers: MAX_PLAYERS,

  setup: ({ ctx, random }) => createGame(ctx.playOrder, random),

  playerView: ({ G, playerID }) => toView(G, playerID ?? null) as unknown as EmbergateState,

  turn: { activePlayers: ActivePlayers.ALL },

  moves: { ...playMoves, ...actMoves },

  endIf: ({ G }): EmbergateResult | undefined => {
    if (G.phase !== 'over') return undefined;
    const scores = Object.fromEntries(Object.entries(G.p).map(([id, p]) => [id, p.power]));
    const best = Math.max(...Object.values(scores));
    // A tie goes to the tied player earliest in turn order, counted from the Initiative.
    const order = Object.keys(scores);
    const from = Math.max(0, order.indexOf(G.initiative));
    const winner = order.map((_, i) => order[(from + i) % order.length] as string).find((id) => scores[id] === best);
    return { winners: winner === undefined ? [] : [winner], scores };
  },
};
