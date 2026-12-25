import { EXTRA_ROLES, STEP_SEC, TIDE_SIZE, VOTE_SEC, type Role } from '../constants';
import { applyAction, nightSteps, powerOf, wakeUp } from '../rules/nightLogic';
import { finalRole, resolveOutcome } from '../rules/outcomeLogic';
import { buildDeck, type SetupOptions } from '../setup/setupLogic';
import type { LightState, Outcome, Stage } from '../types';

export interface Rng {
  Die: (spots: number) => number;
  Shuffle: <T>(deck: T[]) => T[];
}

type Night = Extract<Stage, { kind: 'night' }>;

export const createGame = (order: readonly string[], options: SetupOptions, rng: Rng): LightState => {
  const deck = buildDeck(order.length, options, rng.Shuffle([...EXTRA_ROLES]));
  const dealtOut = rng.Shuffle([...deck]);
  const dealt = Object.fromEntries(order.map((id, i) => [id, dealtOut[TIDE_SIZE + i] as Role]));
  return {
    order: [...order], deck, dealt, cards: { ...dealt }, tide: dealtOut.slice(0, TIDE_SIZE),
    echoRole: null,
    notes: Object.fromEntries(order.map((id) => [id, []])),
    dayMinutes: options.dayMinutes,
    stage: { kind: 'peek', ready: [], endsAt: null },
    log: [],
  };
};

const enterStep = (G: LightState, steps: Night['steps'], step: number, rng: Rng, nowMs: number): void => {
  const role = steps[step];
  if (role === undefined) return startDay(G, nowMs);
  const [min, max] = STEP_SEC[role];
  const seconds = min - 1 + rng.Die(max - min + 1);
  G.stage = { kind: 'night', steps, step, endsAt: nowMs + seconds * 1000, done: [] };
  G.log.push({ kind: 'wake', role });
  return wakeUp(G, role);
};

export const startNight = (G: LightState, rng: Rng, nowMs: number): void => {
  G.log.push({ kind: 'dusk' });
  enterStep(G, nightSteps(G.deck), 0, rng, nowMs);
};

/** Echo and Drifter must act: whoever ran out of time gets a random pick. Every other power is optional. */
const forceMandatory = (G: LightState, rng: Rng): void => {
  for (const id of G.order) {
    if (powerOf(G, id) === 'copy') {
      const others = G.order.filter((x) => x !== id);
      applyAction(G, id, { kind: 'copy', player: others[rng.Die(others.length) - 1] as string });
    }
    if (powerOf(G, id) === 'drift') applyAction(G, id, { kind: 'drift', slot: rng.Die(TIDE_SIZE) - 1 });
  }
};

const startDay = (G: LightState, nowMs: number): void => {
  G.stage = { kind: 'day', endsAt: nowMs + G.dayMinutes * 60_000, ready: [] };
  G.log.push({ kind: 'dawn' });
};

export const startVote = (G: LightState, nowMs: number): void => {
  G.stage = { kind: 'vote', endsAt: nowMs + VOTE_SEC * 1000, votes: {} };
  G.log.push({ kind: 'voteOpen' });
};

const logOutcome = (G: LightState, votes: Readonly<Record<string, string>>, outcome: Outcome): void => {
  for (const id of G.order) {
    const target = votes[id];
    if (target !== undefined) G.log.push({ kind: 'voted', player: id, target });
  }
  for (const player of outcome.drowned) {
    if (outcome.voted.includes(player)) {
      G.log.push({ kind: 'drowned', player });
      continue;
    }
    const by = outcome.drowned.find((id) => finalRole(G.cards[id], G.echoRole) === 'harpooner' && votes[id] === player
      && outcome.drowned.indexOf(id) < outcome.drowned.indexOf(player));
    G.log.push({ kind: 'harpooned', player, by: by ?? player });
  }
  if (outcome.drowned.length === 0) G.log.push({ kind: 'nobody' });
  for (const team of outcome.teams) G.log.push({ kind: 'teamWins', team });
  if (outcome.teams.length === 0) G.log.push({ kind: 'noWinner' });
};

export const finish = (G: LightState, votes: Record<string, string>): void => {
  const outcome = resolveOutcome({ order: G.order, cards: G.cards, echoRole: G.echoRole, votes });
  G.stage = { kind: 'over', votes, outcome };
  logOutcome(G, votes, outcome);
};

/** The current stage's clock ran out. */
export const advance = (G: LightState, rng: Rng, nowMs: number): void => {
  const s = G.stage;
  if (s.kind === 'peek') {
    startNight(G, rng, nowMs);
  } else if (s.kind === 'night') {
    forceMandatory(G, rng);
    enterStep(G, s.steps, s.step + 1, rng, nowMs);
  } else if (s.kind === 'day') {
    startVote(G, nowMs);
  } else if (s.kind === 'vote') {
    finish(G, s.votes);
  }
};
