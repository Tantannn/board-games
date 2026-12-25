import { GATHER_CREDITS, MINE_BONUS, ROLE, STAR_SCOUT_GAIN } from '../constants';
import { pickOptions } from '../draft/draftLogic';
import { hasSector } from '../sectors/sectorLogic';
import { stepDeadline } from '../timer/timerLogic';
import type { StarholdState } from '../types';
import type { RandomApi } from './deck';
import { beginCalls, burnRole, finishTurn, gatherBonus, takeRole } from './flow';
import { autoPayTribute } from './tribute';

const stepKey = (G: StarholdState): string => {
  const s = G.stage;
  if (s.kind === 'draft') return `draft:${G.round}:${s.step}`;
  if (s.kind === 'theater') return `theater:${G.round}:${s.queue[0] ?? ''}`;
  if (s.kind === 'turn') return `turn:${G.round}:${s.call}:${s.actor}`;
  return 'over';
};

/** Re-arms the clock when the step changed since the last call. Runs after every move. */
export const syncClock = (G: StarholdState, nowMs: number): void => {
  const key = stepKey(G);
  if (key === G.clockKey) return;
  G.clockKey = key;
  const step = G.stage.kind === 'turn' ? 'turn' : 'draft';
  G.phaseEndsAt = G.stage.kind === 'over' ? null : stepDeadline(G.timer, step, nowMs);
};

/** Time ran out: take the cheapest legal default for whoever is on the clock. */
export const forceAdvance = (G: StarholdState, random: RandomApi, seats: readonly string[]): void => {
  const s = G.stage;
  if (s.kind === 'draft') {
    const current = s.steps[s.step];
    const options = current?.kind === 'burn' ? s.pool : pickOptions(s.pool, s.down, s.step, s.steps);
    const choice = random.Shuffle([...options])[0];
    if (!current || choice === undefined) return;
    if (current.kind === 'burn') burnRole(G, random, seats, choice);
    else takeRole(G, random, seats, current.player, choice);
    return;
  }
  if (s.kind === 'theater') {
    s.queue.shift();
    if (s.queue.length === 0) beginCalls(G, random, seats);
    return;
  }
  if (s.kind !== 'turn') return;
  autoPayTribute(G);
  const me = G.players[s.actor];
  const hand = G.hands[s.actor];
  const waiting = s.turn.pending.length > 0;
  if (waiting && hand) {
    const kept = s.turn.pending.shift();
    if (kept) hand.push(kept);
    G.deck.push(...s.turn.pending);
    s.turn.pending = [];
  }
  if (me && !s.turn.gathered) {
    me.credits += GATHER_CREDITS + (hasSector(me.station, 'asteroidMine') ? MINE_BONUS : 0);
    s.turn.gathered = true;
    gatherBonus(G);
  } else if (waiting) gatherBonus(G);
  if (me && s.call === ROLE.starScout && !s.turn.gatherOnly && !s.turn.used.includes('ability')) me.credits += STAR_SCOUT_GAIN;
  finishTurn(G, random, seats);
};
