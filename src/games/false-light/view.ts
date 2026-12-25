import { powerOf } from './rules/nightLogic';
import type { LightState, LightView, PublicStage } from './types';

const stageFor = (G: LightState, me: string): PublicStage => {
  const s = G.stage;
  if (s.kind === 'night') return { kind: 'night', steps: s.steps, step: s.step, endsAt: s.endsAt, power: powerOf(G, me) };
  if (s.kind === 'vote') return { kind: 'vote', endsAt: s.endsAt, voted: Object.keys(s.votes), myVote: s.votes[me] ?? null };
  return s;
};

// Built field by field (no spread of G), so a new secret stays hidden until someone lists it here.
export const toView = (G: LightState, playerID: string | null): LightView => {
  const me = playerID ?? '';
  return {
    order: G.order,
    deck: G.deck,
    dayMinutes: G.dayMinutes,
    log: G.log,
    stage: stageFor(G, me),
    myDealt: G.dealt[me] ?? null,
    myNotes: G.notes[me] ?? [],
    reveal: G.stage.kind === 'over'
      ? { dealt: G.dealt, cards: G.cards, tide: G.tide, echoRole: G.echoRole, notes: G.notes }
      : null,
  };
};
