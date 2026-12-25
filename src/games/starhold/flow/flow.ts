import {
  BAILOUT_GAIN, BASE_BUILD_LIMIT, CONSUL_BONUS, ENGINEER_BUILD_LIMIT, ENGINEER_EXTRA_CARDS, HYDROPONICS_CARDS, ROLE,
  VOID_TRADER_BONUS, type RoleId,
} from '../constants';
import { draftSteps, pickOptions, planDraft, seatRing } from '../draft/draftLogic';
import { hasSector, isComplete } from '../sectors/sectorLogic';
import type { StarholdState, TurnState } from '../types';
import { giveCards, type RandomApi } from './deck';
import { activeSeats, hijackerOf, holderOf, isNextTo } from './seats';

export const startRound = (G: StarholdState, random: RandomApi, seats: readonly string[]): void => {
  const active = activeSeats(G, seats);
  G.round++;
  G.picks = Object.fromEntries(seats.map((id) => [id, []]));
  G.reveals = {};
  G.eliminated = null;
  G.hacked = null;
  G.hijack = null;
  const plan = planDraft(random.Shuffle([...G.roleDeck]), active.length);
  G.log.push({ kind: 'draft', round: G.round, up: plan.up });
  const chip = active.includes(G.chip) ? G.chip : (active[0] ?? G.chip);
  G.stage = {
    kind: 'draft', steps: draftSteps(active, chip), step: 0,
    pool: plan.pool, poolSize: plan.pool.length, up: plan.up, down: plan.down,
  };
  advanceDraft(G, random, seats);
};

type DraftStage = Extract<StarholdState['stage'], { kind: 'draft' }>;

const dropFromPool = (stage: DraftStage, role: RoleId): void => {
  stage.pool = stage.pool.filter((r) => r !== role);
  stage.poolSize = stage.pool.length;
  if (stage.down === role) stage.down = null;
};

/** Plays every draft step that needs no human: culls, forced burns, quit players, and the end of the draft. */
export const advanceDraft = (G: StarholdState, random: RandomApi, seats: readonly string[]): void => {
  while (G.stage.kind === 'draft') {
    const stage = G.stage;
    const current = stage.steps[stage.step];
    if (!current) {
      finishDraft(G, random, seats);
      return;
    }
    const gone = G.left.includes(current.player);
    const randomChoice = random.Shuffle([...(current.kind === 'pick' ? pickOptions(stage.pool, stage.down, stage.step, stage.steps) : stage.pool)])[0];
    if (current.kind === 'cull' || (current.kind === 'burn' && (gone || stage.pool.length <= 1))) {
      if (randomChoice !== undefined) dropFromPool(stage, randomChoice);
      stage.step++;
      continue;
    }
    if (!gone) return;
    if (randomChoice !== undefined) {
      dropFromPool(stage, randomChoice);
      G.picks[current.player]?.push(randomChoice);
    }
    stage.step++;
  }
};

export const takeRole = (G: StarholdState, random: RandomApi, seats: readonly string[], id: string, role: RoleId): void => {
  if (G.stage.kind !== 'draft') return;
  dropFromPool(G.stage, role);
  G.picks[id]?.push(role);
  G.stage.step++;
  advanceDraft(G, random, seats);
};

export const burnRole = (G: StarholdState, random: RandomApi, seats: readonly string[], role: RoleId): void => {
  if (G.stage.kind !== 'draft') return;
  dropFromPool(G.stage, role);
  G.stage.step++;
  advanceDraft(G, random, seats);
};

const finishDraft = (G: StarholdState, random: RandomApi, seats: readonly string[]): void => {
  const queue = seatRing(activeSeats(G, seats), G.chip)
    .filter((id) => hasSector(G.players[id]?.station ?? [], 'simChamber'));
  if (queue.length > 0) {
    G.stage = { kind: 'theater', queue };
    return;
  }
  beginCalls(G, random, seats);
};

export const beginCalls = (G: StarholdState, random: RandomApi, seats: readonly string[]): void => {
  callFrom(G, random, seats, 0);
};

/** `gatherOnly` = the holder of a hijacked role; `resumed` = the hijacker taking that turn over. */
type TurnPart = 'full' | 'gatherOnly' | 'resumed';

const freshTurn = (role: RoleId, part: TurnPart): TurnState => ({
  gathered: part === 'resumed', gatherOnly: part === 'gatherOnly', pending: [], built: 0,
  buildLimit: role === ROLE.chiefEngineer ? ENGINEER_BUILD_LIMIT : BASE_BUILD_LIMIT,
  used: [], spent: 0, spyTarget: null, spyCard: null, spyBuilt: false,
});

const startTurn = (G: StarholdState, seats: readonly string[], role: RoleId, actor: string, part: TurnPart): void => {
  const turn = freshTurn(role, part);
  G.stage = { kind: 'turn', call: role, actor, turn };
  if (part === 'gatherOnly') return;
  const me = G.players[actor];
  if (me && role === ROLE.consul && isNextTo(activeSeats(G, seats), actor, G.chip)) {
    me.credits += CONSUL_BONUS;
    G.log.push({ kind: 'consul', player: actor, credits: CONSUL_BONUS });
  }
  if (part === 'resumed') {
    turn.used.push(...(G.hijack?.used ?? []));
    gatherBonus(G);
  }
};

/** Void Trader and Chief Engineer: extra gold or cards once the gather step is over. */
export const gatherBonus = (G: StarholdState): void => {
  if (G.stage.kind !== 'turn' || G.stage.turn.gatherOnly) return;
  const { call, actor } = G.stage;
  const me = G.players[actor];
  if (me && call === ROLE.voidTrader) me.credits += VOID_TRADER_BONUS;
  if (call === ROLE.chiefEngineer) giveCards(G, actor, ENGINEER_EXTRA_CARDS);
};

/** The gather step is over. A hijacked holder's turn ends with it. */
export const afterGather = (G: StarholdState, random: RandomApi, seats: readonly string[]): void => {
  if (G.stage.kind !== 'turn') return;
  if (G.stage.turn.gatherOnly) finishTurn(G, random, seats);
  else gatherBonus(G);
};

/** Calls roles from deck position `from`; stops at the first live holder, or ends the round. */
export const callFrom = (G: StarholdState, random: RandomApi, seats: readonly string[], from: number): void => {
  for (const role of G.roleDeck.slice(from)) {
    const holder = holderOf(G, role);
    // Nobody answers for a neutralized role, held or not: the table must not learn who had it.
    if (G.eliminated === role) {
      G.log.push({ kind: 'skipped', role });
      if (role === ROLE.commander) G.chipClaim = holder;
      continue;
    }
    if (holder === null) continue;
    G.reveals[role] = holder;
    G.log.push({ kind: 'called', role, player: holder });
    const thief = hijackerOf(G, role);
    if (thief !== null) G.log.push({ kind: 'hijacked', role, by: thief, holder });
    if (G.hacked?.role === role) siphon(G, G.hacked.by, holder);
    if (role === ROLE.commander) takeChip(G, holder);
    startTurn(G, seats, role, holder, thief === null ? 'full' : 'gatherOnly');
    return;
  }
  endRound(G, random, seats);
};

const siphon = (G: StarholdState, thief: string, victim: string): void => {
  const from = G.players[victim];
  const to = G.players[thief];
  if (!from || !to || thief === victim) return;
  G.log.push({ kind: 'hacked', from: victim, to: thief, credits: from.credits });
  to.credits += from.credits;
  from.credits = 0;
};

const takeChip = (G: StarholdState, id: string): void => {
  G.chip = id;
  G.log.push({ kind: 'chip', player: id });
};

const endRound = (G: StarholdState, random: RandomApi, seats: readonly string[]): void => {
  if (G.chipClaim !== null) takeChip(G, G.chipClaim);
  G.chipClaim = null;
  if (G.completed.length > 0) {
    G.stage = { kind: 'over' };
    return;
  }
  startRound(G, random, seats);
};

/** End-of-turn effects, then the next turn: a waiting hijacker's, or the next role's. */
export const finishTurn = (G: StarholdState, random: RandomApi, seats: readonly string[]): void => {
  if (G.stage.kind !== 'turn') return;
  const { actor, call, turn } = G.stage;
  const me = G.players[actor];
  if (me && call === ROLE.nanoRecycler && turn.spent > 0) {
    me.credits += turn.spent;
    G.log.push({ kind: 'refund', player: actor, credits: turn.spent });
  }
  if (me) {
    if (hasSector(me.station, 'hydroponicsBay') && (G.hands[actor]?.length ?? 0) === 0) giveCards(G, actor, HYDROPONICS_CARDS);
    if (hasSector(me.station, 'bailoutProtocol') && me.credits === 0) me.credits += BAILOUT_GAIN;
  }
  const thief = turn.gatherOnly ? hijackerOf(G, call) : null;
  if (thief !== null) startTurn(G, seats, call, thief, 'resumed');
  else callFrom(G, random, seats, G.roleDeck.indexOf(call) + 1);
};

export const markComplete = (G: StarholdState, id: string): void => {
  const station = G.players[id]?.station;
  if (!station || !isComplete(station, G.goal) || G.completed.includes(id)) return;
  G.completed.push(id);
  G.log.push({ kind: 'complete', player: id });
};
