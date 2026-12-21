import {
  BASE_BUILD_LIMIT, ENGINEER_BUILD_LIMIT, ENGINEER_EXTRA_CARDS, ROLE, VOID_TRADER_BONUS, CONSUL_BONUS,
  BAILOUT_GAIN, GATHER_CREDITS, HYDROPONICS_CARDS, MINE_BONUS, STAR_SCOUT_GAIN, TRIBUTE_AMOUNT,
  type RoleId, type SectorId,
} from '../constants';
import { draftSteps, pickOptions, planDraft, seatRing } from '../draft/draftLogic';
import { hasSector, isComplete } from '../sectors/sectorLogic';
import { stepDeadline } from '../timer/timerLogic';
import type { StarholdState, TurnState } from '../types';

export interface RandomApi { Shuffle: <T>(deck: T[]) => T[] }

export const activeSeats = (G: StarholdState, seats: readonly string[]): string[] =>
  seats.filter((id) => !G.left.includes(id));

export const holderOf = (G: StarholdState, role: RoleId): string | null =>
  Object.entries(G.picks).find(([id, roles]) => roles.includes(role) && !G.left.includes(id))?.[0] ?? null;

export const draw = (G: StarholdState, random: RandomApi, count: number): SectorId[] => {
  const out: SectorId[] = [];
  for (let i = 0; i < count; i++) {
    if (G.deck.length === 0) {
      G.deck = random.Shuffle(G.discard);
      G.discard = [];
    }
    const card = G.deck.shift();
    if (card === undefined) break;
    out.push(card);
  }
  return out;
};

export const giveCards = (G: StarholdState, random: RandomApi, id: string, count: number): void => {
  G.hands[id]?.push(...draw(G, random, count));
};

const freshTurn = (buildLimit: number): TurnState =>
  ({
    gathered: false, pending: [], built: 0, buildLimit, used: [], spent: 0,
    spyTarget: null, spyCard: null, spyBuilt: false,
  });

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

/** Seated neighbours (left or right) among players still in the game. */
export const isNextTo = (seats: readonly string[], a: string, b: string): boolean => {
  const i = seats.indexOf(a);
  const j = seats.indexOf(b);
  if (i < 0 || j < 0 || i === j) return false;
  const gap = Math.abs(i - j);
  return gap === 1 || gap === seats.length - 1;
};

const startTurn = (G: StarholdState, random: RandomApi, seats: readonly string[], role: RoleId, actor: string): void => {
  const engineer = role === ROLE.chiefEngineer;
  G.stage = { kind: 'turn', call: role, actor, turn: freshTurn(engineer ? ENGINEER_BUILD_LIMIT : BASE_BUILD_LIMIT) };
  const me = G.players[actor];
  if (me && role === ROLE.voidTrader) me.credits += VOID_TRADER_BONUS;
  if (engineer) giveCards(G, random, actor, ENGINEER_EXTRA_CARDS);
  if (me && role === ROLE.consul && isNextTo(activeSeats(G, seats), actor, G.chip)) {
    me.credits += CONSUL_BONUS;
    G.log.push({ kind: 'consul', player: actor, credits: CONSUL_BONUS });
  }
};

/** Calls roles from deck position `from`; stops at the first live holder, or ends the round. */
export const callFrom = (G: StarholdState, random: RandomApi, seats: readonly string[], from: number): void => {
  for (let i = from; i < G.roleDeck.length; i++) {
    const role = G.roleDeck[i];
    const holder = role === undefined ? null : holderOf(G, role);
    if (role === undefined || holder === null) continue;
    G.reveals[role] = holder;
    G.log.push({ kind: 'called', role, player: holder });
    if (G.eliminated === role) {
      G.log.push({ kind: 'skipped', role, player: holder });
      if (role === ROLE.commander) G.chipClaim = holder;
      continue;
    }
    const thief = G.hijack?.role === role && !G.left.includes(G.hijack.by) && G.hijack.by !== holder ? G.hijack.by : null;
    if (thief !== null) G.log.push({ kind: 'hijacked', role, by: thief, holder });
    const actor = thief ?? holder;
    if (G.hacked?.role === role) siphon(G, G.hacked.by, holder);
    if (role === ROLE.commander) takeChip(G, actor);
    startTurn(G, random, seats, role, actor);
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

/** End-of-turn sector effects, then the next role is called. */
export const finishTurn = (G: StarholdState, random: RandomApi, seats: readonly string[]): void => {
  if (G.stage.kind !== 'turn') return;
  const { actor, call, turn } = G.stage;
  const me = G.players[actor];
  if (me && call === ROLE.nanoRecycler && turn.spent > 0) {
    me.credits += turn.spent;
    G.log.push({ kind: 'refund', player: actor, credits: turn.spent });
  }
  if (me) {
    if (hasSector(me.station, 'hydroponicsBay') && (G.hands[actor]?.length ?? 0) === 0) {
      giveCards(G, random, actor, HYDROPONICS_CARDS);
    }
    if (hasSector(me.station, 'bailoutProtocol') && me.credits === 0) me.credits += BAILOUT_GAIN;
  }
  callFrom(G, random, seats, G.roleDeck.indexOf(call) + 1);
};

export const markComplete = (G: StarholdState, id: string): void => {
  const station = G.players[id]?.station;
  if (!station || !isComplete(station, G.goal) || G.completed.includes(id)) return;
  G.completed.push(id);
  G.log.push({ kind: 'complete', player: id });
};

const stepKey = (G: StarholdState): string => {
  const s = G.stage;
  if (s.kind === 'draft') return `draft:${G.round}:${s.step}`;
  if (s.kind === 'theater') return `theater:${G.round}:${s.queue[0] ?? ''}`;
  if (s.kind === 'turn') return `turn:${G.round}:${s.call}`;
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
  if (s.turn.pending.length > 0 && hand) {
    const kept = s.turn.pending.shift();
    if (kept) hand.push(kept);
    G.deck.push(...s.turn.pending);
    s.turn.pending = [];
  }
  if (me && !s.turn.gathered) {
    const base = s.call === ROLE.starScout ? STAR_SCOUT_GAIN : GATHER_CREDITS;
    me.credits += base + (hasSector(me.station, 'asteroidMine') && s.call !== ROLE.starScout ? MINE_BONUS : 0);
    s.turn.gathered = true;
  }
  finishTurn(G, random, seats);
};


/** Pays a pending Galactic CEO tribute for a player who ran out of time (Credit first, else a card). */
export const autoPayTribute = (G: StarholdState): void => {
  const tribute = G.tribute;
  if (!tribute) return;
  const payer = G.players[tribute.payer];
  const hand = G.hands[tribute.payer];
  if (payer && payer.credits >= TRIBUTE_AMOUNT) settleTribute(G, 'credit', 0);
  else if (hand && hand.length > 0) settleTribute(G, 'card', 0);
  else G.tribute = null;
};

export const settleTribute = (G: StarholdState, what: 'credit' | 'card', card: number): void => {
  const tribute = G.tribute;
  if (!tribute) return;
  const payer = G.players[tribute.payer];
  const owner = G.players[tribute.to];
  if (what === 'credit' && payer && owner) {
    payer.credits -= TRIBUTE_AMOUNT;
    owner.credits += TRIBUTE_AMOUNT;
  }
  if (what === 'card') {
    const given = G.hands[tribute.payer]?.splice(card, 1)[0];
    if (given) G.hands[tribute.to]?.push(given);
  }
  G.log.push({ kind: 'tributePaid', from: tribute.payer, to: tribute.to, what });
  G.tribute = null;
};
