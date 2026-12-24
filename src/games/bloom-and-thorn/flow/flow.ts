import { BLOOMS_PER_PLAYER, POINTS_TO_WIN, THORNS_PER_PLAYER, type Disc } from '../constants';
import { activeIds, bloomsUp, gardenerOf } from '../rules/ruleLogic';
import type { BloomState } from '../types';

export interface Rng { Die: (spots: number) => number }

const fullSet = (): Disc[] => [
  ...Array.from({ length: BLOOMS_PER_PLAYER }, (): Disc => 'bloom'),
  ...Array.from({ length: THORNS_PER_PLAYER }, (): Disc => 'thorn'),
];

export const createGame = (order: readonly string[], rng: Rng): BloomState => {
  const first = order[rng.Die(order.length) - 1] as string;
  const gardeners: BloomState['gardeners'] = {};
  for (const id of order) gardeners[id] = { hand: fullSet(), stack: [], points: 0, out: false, passed: false };
  return {
    order: [...order], gardeners,
    stage: { kind: 'place', first, pending: [...order] },
    log: [{ kind: 'round', first }],
  };
};

/** Every placed disc goes back to its owner's hand. */
const collect = (G: BloomState): void => {
  for (const g of Object.values(G.gardeners)) {
    g.hand.push(...g.stack.map((d) => d.kind));
    g.stack = [];
    g.passed = false;
  }
};

const startRound = (G: BloomState, first: string): void => {
  G.stage = { kind: 'place', first, pending: activeIds(G) };
  G.log.push({ kind: 'round', first });
};

/** Starts the next round, or ends the game when one gardener is left. */
export const nextRound = (G: BloomState, first: string): void => {
  const left = activeIds(G);
  const winner = left[0];
  if (left.length === 1 && winner !== undefined) return endGame(G, winner);
  startRound(G, first);
};

const endGame = (G: BloomState, winner: string): void => {
  G.stage = { kind: 'over', winner };
  G.log.push({ kind: 'win', player: winner });
};

export const startFlip = (G: BloomState, challenger: string, bid: number): void => {
  G.stage = { kind: 'flip', challenger, bid };
  G.log.push({ kind: 'challenger', player: challenger, bid });
};

export const succeed = (G: BloomState, challenger: string): void => {
  const g = gardenerOf(G, challenger);
  g.points += 1;
  G.log.push({ kind: 'success', player: challenger });
  if (g.points >= POINTS_TO_WIN) return endGame(G, challenger);
  collect(G);
  nextRound(G, challenger);
};

const loseDisc = (G: BloomState, who: string, index: number): void => {
  const g = gardenerOf(G, who);
  g.hand.splice(index, 1);
  G.log.push({ kind: 'lose', player: who });
  if (g.hand.length > 0) return;
  g.out = true;
  G.log.push({ kind: 'out', player: who });
};

export const fail = (G: BloomState, challenger: string, owner: string, rng: Rng): void => {
  G.log.push({ kind: 'fail', player: challenger, owner });
  collect(G);
  const c = gardenerOf(G, challenger);
  if (owner !== challenger) {
    loseDisc(G, challenger, rng.Die(c.hand.length) - 1);
    return nextRound(G, c.out ? owner : challenger);
  }
  if (c.hand.length > 1) {
    G.stage = { kind: 'discard', who: challenger };
    return;
  }
  loseDisc(G, challenger, 0);
  if (activeIds(G).length > 1) {
    G.stage = { kind: 'chooseFirst', who: challenger };
    return;
  }
  nextRound(G, challenger);
};

export const finishDiscard = (G: BloomState, who: string, kind: Disc): void => {
  const g = gardenerOf(G, who);
  loseDisc(G, who, g.hand.indexOf(kind));
  nextRound(G, who);
};

export const flipDisc = (G: BloomState, challenger: string, owner: string, index: number, rng: Rng): void => {
  const disc = gardenerOf(G, owner).stack[index];
  if (!disc) return;
  disc.up = true;
  G.log.push({ kind: 'flip', player: challenger, owner, disc: disc.kind });
  if (disc.kind === 'thorn') return fail(G, challenger, owner, rng);
  if (G.stage.kind === 'flip' && bloomsUp(G) >= G.stage.bid) succeed(G, challenger);
};
