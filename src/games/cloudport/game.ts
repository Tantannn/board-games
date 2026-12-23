import type { Game } from 'boardgame.io';
import { ActivePlayers } from 'boardgame.io/core';
import {
  CARGO_IDS, MAX_PLAYERS, MIN_PLAYERS, SHARE_COPIES, START_CASH, START_SHARES, agentsFor,
} from './constants';
import { emptySpots, startRun } from './flow/flow';
import { admiralMoves } from './moves/admiralMoves';
import { flightMoves } from './moves/flightMoves';
import { loanMoves } from './moves/loanMoves';
import { placeMoves } from './moves/placeMoves';
import { fortune } from './rules/moneyLogic';
import { pickWinners } from './rules/winnerLogic';
import type { CloudportResult, CloudportState, Share } from './types';
import { toView } from './view';

export const Cloudport: Game<CloudportState> = {
  name: 'cloudport',
  minPlayers: MIN_PLAYERS,
  maxPlayers: MAX_PLAYERS,

  setup: ({ ctx, random }) => {
    const seats = ctx.playOrder;
    const deck = random.Shuffle(CARGO_IDS.flatMap((c) => Array<typeof c>(SHARE_COPIES).fill(c)));
    const shares: Record<string, Share[]> = Object.fromEntries(
      seats.map((id) => [id, deck.splice(0, START_SHARES).map((cargo) => ({ cargo, mortgaged: false }))]),
    );
    const bank = Object.fromEntries(
      CARGO_IDS.map((c) => [c, deck.filter((x) => x === c).length]),
    ) as CloudportState['bank'];
    const G: CloudportState = {
      run: 1,
      step: -1,
      admiral: seats[random.Die(seats.length) - 1] ?? '0',
      cash: Object.fromEntries(seats.map((id) => [id, START_CASH])),
      shares,
      bank,
      track: { brass: 0, amber: 0, silk: 0, aether: 0 },
      ships: [],
      spots: emptySpots(),
      agents: Object.fromEntries(seats.map((id) => [id, agentsFor(seats.length)])),
      stage: { kind: 'over' },
      log: [],
    };
    startRun(G);
    return G;
  },

  playerView: ({ G, playerID }) => toView(G, playerID ?? null) as unknown as CloudportState,

  turn: { activePlayers: ActivePlayers.ALL },

  moves: { ...admiralMoves, ...placeMoves, ...flightMoves, ...loanMoves },

  endIf: ({ G }): CloudportResult | undefined => {
    if (G.stage.kind !== 'over') return undefined;
    const contenders = Object.keys(G.cash).map((id) => ({
      id,
      score: fortune(G.cash[id] ?? 0, G.shares[id] ?? [], G.track),
      shares: G.shares[id]?.length ?? 0,
      cash: G.cash[id] ?? 0,
    }));
    return { winners: pickWinners(contenders), scores: Object.fromEntries(contenders.map((c) => [c.id, c.score])) };
  },
};
