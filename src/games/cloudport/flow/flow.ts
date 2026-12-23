import { CARGO_IDS, GATE, SPOT_IDS, TRACK, agentsFor, scriptFor, type SpotId, type Step } from '../constants';
import { openSlot } from '../rules/placeLogic';
import type { CloudportState, Stage } from '../types';
import { settle } from './settle';

export const emptySpots = (): Record<SpotId, string | null> =>
  Object.fromEntries(SPOT_IDS.map((s) => [s, null])) as Record<SpotId, string | null>;

/** Seats clockwise, starting at `first`. */
export const clockwise = (seats: readonly string[], first: string): string[] => {
  const i = Math.max(0, seats.indexOf(first));
  return [...seats.slice(i), ...seats.slice(0, i)];
};

export const startRun = (G: CloudportState): void => {
  G.stage = { kind: 'auction', actor: G.admiral, high: null, passed: [] };
  G.log.push({ kind: 'run', run: G.run, first: G.admiral });
};

const corsairStage = (G: CloudportState): Stage | null => {
  const queue = [G.spots.captain, G.spots.mate].filter((id) => id !== null);
  const [actor] = queue;
  const boardable = G.ships.some((s) => s.space === GATE && openSlot(s) !== null);
  return actor !== undefined && boardable ? { kind: 'board', actor, queue } : null;
};

export const navigateStage = (G: CloudportState, queue: ('navJunior' | 'navChief')[]): Stage | null => {
  const [first] = queue;
  const actor = first ? G.spots[first] : null;
  return actor !== null && G.ships.some((s) => s.status === 'sailing') ? { kind: 'navigate', actor, queue } : null;
};

export const plunderStage = (G: CloudportState): Stage | null => {
  const actor = G.spots.captain ?? G.spots.mate;
  const pending = G.ships.some((s) => s.status === 'sailing' && s.space === GATE);
  return actor !== null && pending ? { kind: 'plunder', actor } : null;
};

const finishRun = (G: CloudportState, seats: readonly string[]): Stage | null => {
  settle(G);
  if (CARGO_IDS.some((c) => G.track[c] === TRACK.length - 1)) return { kind: 'over' };
  G.run += 1;
  G.agents = Object.fromEntries(seats.map((id) => [id, agentsFor(seats.length)]));
  startRun(G);
  return null;
};

/** The stage for one script step, or null when nobody has anything to do in it. */
const stageFor = (G: CloudportState, step: Step, seats: readonly string[]): Stage | null => {
  switch (step) {
    case 'place': {
      const queue = clockwise(seats, G.admiral).filter((id) => (G.agents[id] ?? 0) > 0);
      const [actor] = queue;
      return actor === undefined ? null : { kind: 'place', actor, queue };
    }
    case 'roll':
      return G.ships.some((s) => s.status === 'sailing') ? { kind: 'roll', actor: G.admiral } : null;
    case 'board':
      return corsairStage(G);
    case 'navigate':
      return navigateStage(G, (['navJunior', 'navChief'] as const).filter((r) => G.spots[r] !== null));
    case 'plunder':
      return plunderStage(G);
    case 'settle':
      return finishRun(G, seats);
  }
};

/** Advances through the Sky-Run script until someone has to act (or the next auction opens). */
export const nextStep = (G: CloudportState, seats: readonly string[]): void => {
  const script = scriptFor(seats.length);
  for (let step = G.step + 1; step < script.length; step += 1) {
    G.step = step;
    const kind = script[step] as Step;
    const stage = stageFor(G, kind, seats);
    if (stage) G.stage = stage;
    if (stage || kind === 'settle') return;
  }
};
