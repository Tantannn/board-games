import { pickOptions } from './draft/draftLogic';
import type { StarholdState, StarholdView } from './types';

type DraftStage = Extract<StarholdState['stage'], { kind: 'draft' }>;

// Only the player who is picking sees the roles on offer.
const draftOptionsFor = (stage: DraftStage, me: string): DraftStage['pool'] => {
  const current = stage.steps[stage.step];
  if (current?.player !== me) return [];
  if (current.kind === 'burn') return stage.pool;
  return current.kind === 'pick' ? pickOptions(stage.pool, stage.down, stage.step, stage.steps) : [];
};

// The Corporate Spy sees the hand they chose to look at.
const peekFor = (G: StarholdState, stage: StarholdState['stage'], me: string): StarholdView['peek'] => {
  if (stage.kind !== 'turn' || stage.actor !== me || stage.turn.spyTarget === null) return [];
  return G.hands[stage.turn.spyTarget] ?? [];
};

/** Strips secrets: other players' hands and roles, the deck, a stolen card, unannounced targets, a neutralized Commander. */
export const toView = (G: StarholdState, playerID: string | null): StarholdView => {
  const { deck, hands, picks, hacked, hijack, chipClaim, stage, ...rest } = G;
  const me = playerID ?? '';
  const turn = stage.kind === 'turn' && stage.actor !== me
    ? { ...stage, turn: { ...stage.turn, pending: [], spyCard: null } }
    : stage;
  return {
    ...rest,
    stage: stage.kind === 'draft'
      ? { ...stage, pool: draftOptionsFor(stage, me), down: null }
      : turn,
    deckSize: deck.length,
    handSizes: Object.fromEntries(Object.entries(hands).map(([id, h]) => [id, h.length])),
    hand: hands[me] ?? [],
    myRoles: picks[me] ?? [],
    myHack: hacked !== null && hacked.by === me ? hacked.role : null,
    myHijack: hijack !== null && hijack.by === me ? hijack.role : null,
    peek: peekFor(G, stage, me),
  };
};
