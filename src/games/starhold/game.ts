import type { Game } from 'boardgame.io';
import { ActivePlayers, INVALID_MOVE } from 'boardgame.io/core';
import { PURPLE_IN_DECK, SECTORS, slotOf, START_CREDITS, START_HAND, stationGoal, type RoleId, type SectorId } from './constants';
import { forceAdvance, syncClock } from './flow/clock';
import { giveCards } from './flow/deck';
import { advanceDraft, beginCalls, finishTurn, startRound } from './flow/flow';
import { activeSeats } from './flow/seats';
import { parseRoleSetup, resolveDeck } from './draft/roleSetLogic';
import { draftMoves } from './moves/draftMoves';
import { expansionMoves } from './moves/expansionMoves';
import { serverMove } from './moves/guards';
import { roleMoves } from './moves/roleMoves';
import { turnMoves } from './moves/turnMoves';
import { pickWinners, scoreStation, type ScoreBreakdown } from './scoring/scoringLogic';
import { parseTimer, TIME_UP_SKEW_MS } from './timer/timerLogic';
import type { StarholdState } from './types';
import { toView } from './view';

export interface StarholdResult {
  winners: string[];
  scores: Record<string, ScoreBreakdown>;
}

const scoreAll = (G: StarholdState, ids: readonly string[]): Record<string, ScoreBreakdown> =>
  Object.fromEntries(ids.map((id) => {
    const p = G.players[id];
    const rank = G.completed.indexOf(id);
    return [id, scoreStation({
      station: p?.station ?? [], hand: G.hands[id] ?? [], credits: p?.credits ?? 0, tucked: p?.tucked ?? 0,
      hasChip: G.chip === id, finishRank: rank < 0 ? null : rank, marks: p?.marks ?? [], goal: G.goal,
      anomalyWild: p?.anomalyRound != null && p.anomalyRound < G.round,
    })];
  }));

// Highest slot among the roles this player revealed in the final round.
const topRankOf = (G: StarholdState, id: string): number =>
  Math.max(0, ...(Object.entries(G.reveals) as [string, string][])
    .filter(([role, holder]) => holder === id && Number(role) !== G.eliminated)
    .map(([role]) => slotOf(Number(role) as RoleId)));

export const Starhold: Game<StarholdState> = {
  name: 'starhold',
  minPlayers: 2,
  maxPlayers: 8,

  setup: ({ ctx, random }, setupData?: unknown) => {
    const basic = SECTORS.filter((s) => s.type !== 'experimental')
      .flatMap((s) => Array<SectorId>(s.copies).fill(s.id));
    const purple = random.Shuffle(SECTORS.filter((s) => s.type === 'experimental').map((s) => s.id))
      .slice(0, PURPLE_IN_DECK);
    const seats = ctx.playOrder;
    const G: StarholdState = {
      round: 0,
      goal: stationGoal(ctx.numPlayers),
      stage: { kind: 'over' },
      players: Object.fromEntries(seats.map((id) => [id, { credits: START_CREDITS, station: [], tucked: 0, marks: [], anomalyRound: null }])),
      hands: Object.fromEntries(seats.map((id) => [id, []])),
      deck: random.Shuffle([...basic, ...purple]),
      picks: {},
      chip: random.Shuffle([...seats])[0] ?? '0',
      reveals: {},
      eliminated: null,
      hacked: null,
      hijack: null,
      tribute: null,
      roleDeck: resolveDeck(parseRoleSetup(setupData), (xs) => random.Shuffle([...xs])[0] as never, ctx.numPlayers),
      chipClaim: null,
      completed: [],
      log: [],
      left: [],
      timer: parseTimer(setupData),
      phaseEndsAt: null,
      clockStarted: false,
      clockKey: '',
    };
    for (const id of seats) giveCards(G, id, START_HAND);
    startRound(G, random, seats);
    syncClock(G, Date.now());
    return G;
  },

  playerView: ({ G, playerID }) => toView(G, playerID ?? null),

  turn: {
    activePlayers: ActivePlayers.ALL,
    onMove: ({ G }) => syncClock(G, Date.now()),
  },

  moves: {
    ...draftMoves,
    ...turnMoves,
    ...roleMoves,
    ...expansionMoves,

    // onMove re-arms the clock once the key is cleared.
    startClock: serverMove(({ G }) => {
      if (G.clockStarted) return INVALID_MOVE;
      G.clockStarted = true;
      G.clockKey = '';
    }),

    // Any client may call this when its clock shows 0; the server checks the deadline itself.
    timeUp: serverMove(({ G, ctx, random }) => {
      if (G.timer.mode !== 'advance' || G.phaseEndsAt === null) return INVALID_MOVE;
      if (Date.now() < G.phaseEndsAt - TIME_UP_SKEW_MS) return INVALID_MOVE;
      forceAdvance(G, random, ctx.playOrder);
    }),

    quit: serverMove(({ G, ctx, playerID, random }) => {
      if (G.left.includes(playerID)) return INVALID_MOVE;
      G.left.push(playerID);
      G.log.push({ kind: 'left', player: playerID });
      if (G.tribute?.payer === playerID || G.tribute?.to === playerID) G.tribute = null;
      const stage = G.stage;
      if (activeSeats(G, ctx.playOrder).length <= 1) return;
      if (stage.kind === 'draft') advanceDraft(G, random, ctx.playOrder);
      if (stage.kind === 'theater') {
        stage.queue = stage.queue.filter((id) => id !== playerID);
        if (stage.queue.length === 0) beginCalls(G, random, ctx.playOrder);
      }
      if (stage.kind === 'turn' && stage.actor === playerID) finishTurn(G, random, ctx.playOrder);
    }),
  },

  endIf: ({ G, ctx }): StarholdResult | undefined => {
    const active = activeSeats(G, ctx.playOrder);
    if (G.stage.kind !== 'over' && active.length > 1) return undefined;
    const scores = scoreAll(G, active);
    const entries = active.map((id) => ({ id, total: scores[id]?.total ?? 0, topRank: topRankOf(G, id) }));
    return { winners: entries.length > 0 ? pickWinners(entries) : [], scores };
  },
};
