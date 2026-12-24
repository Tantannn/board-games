import {
  CARDS_PER_PLAYER, COPIES_PER_ROLE, ROLES, START_COINS, START_COINS_DUEL, TREASURY_TOTAL,
  type ActionId, type Role,
} from '../constants';
import { aliveCount, aliveIds, blockers, isAlive, nextAlive, nobleOf } from '../rules/ruleLogic';
import type { CrownState, Then } from '../types';

export interface Rng { Shuffle: <T>(items: T[]) => T[]; Die: (spots: number) => number }

export const createGame = (order: readonly string[], rng: Rng): CrownState => {
  const coins = order.length === 2 ? START_COINS_DUEL : START_COINS;
  const deck = rng.Shuffle(ROLES.flatMap((r) => Array.from({ length: COPIES_PER_ROLE }, () => r)));
  const nobles: CrownState['nobles'] = {};
  for (const id of order) {
    nobles[id] = { coins, cards: Array.from({ length: CARDS_PER_PLAYER }, () => ({ role: deck.pop() as Role, revealed: false })) };
  }
  const first = order[rng.Die(order.length) - 1] as string;
  return {
    order: [...order], nobles, deck, treasury: TREASURY_TOTAL - coins * order.length,
    stage: { kind: 'declare', actor: first }, log: [{ kind: 'turn', player: first }],
  };
};

const takeCoins = (G: CrownState, id: string, n: number): number => {
  const got = Math.min(n, G.treasury);
  G.treasury -= got;
  nobleOf(G, id).coins += got;
  return got;
};

export const payTreasury = (G: CrownState, id: string, n: number): void => {
  nobleOf(G, id).coins -= n;
  G.treasury += n;
};

export const refundCost = (G: CrownState, id: string, n: number): void => {
  G.treasury -= n;
  nobleOf(G, id).coins += n;
};

export const endTurn = (G: CrownState, from: string): void => {
  if (G.stage.kind === 'over') return;
  const next = nextAlive(G, from);
  G.stage = { kind: 'declare', actor: next };
  G.log.push({ kind: 'turn', player: next });
};

/** Reveals one card; exiles the noble when none are left and ends the game at one survivor. */
export const revealCard = (G: CrownState, who: string, index: number): void => {
  const noble = nobleOf(G, who);
  const card = noble.cards[index];
  if (!card) return;
  card.revealed = true;
  G.log.push({ kind: 'lose', player: who, role: card.role });
  if (aliveCount(noble) > 0) return;
  G.treasury += noble.coins;
  noble.coins = 0;
  G.log.push({ kind: 'exile', player: who });
  const left = aliveIds(G);
  if (left.length <= 1) {
    G.stage = { kind: 'over' };
    if (left[0] !== undefined) G.log.push({ kind: 'win', player: left[0] });
  }
};

export const continueThen = (G: CrownState, then: Then, rng: Rng): void => {
  if (G.stage.kind === 'over') return;
  if (then.k === 'turnEnd') return endTurn(G, then.actor);
  if (then.k === 'proceed') return proceedAction(G, then.actor, then.action, then.target, rng);
  return resolveAction(G, then.actor, then.action, then.target, rng);
};

export const loseInfluence = (G: CrownState, who: string, then: Then, rng: Rng): void => {
  const noble = nobleOf(G, who);
  const open = noble.cards.map((c, i) => (c.revealed ? -1 : i)).filter((i) => i >= 0);
  if (open.length === 0) return continueThen(G, then, rng);
  if (open.length > 1) {
    G.stage = { kind: 'lose', who, then };
    return;
  }
  revealCard(G, who, open[0] as number);
  continueThen(G, then, rng);
};

/** A proven claim: the card goes back into the deck and a fresh one is drawn. */
export const proveClaim = (G: CrownState, who: string, role: Role, rng: Rng): void => {
  const card = nobleOf(G, who).cards.find((c) => !c.revealed && c.role === role);
  if (!card) return;
  G.log.push({ kind: 'proved', player: who, role });
  G.deck.push(card.role);
  G.deck = rng.Shuffle(G.deck);
  card.role = G.deck.pop() as Role;
};

export const holds = (G: CrownState, who: string, role: Role): boolean =>
  nobleOf(G, who).cards.some((c) => !c.revealed && c.role === role);

export const proceedAction = (G: CrownState, actor: string, action: ActionId, target: string | null, rng: Rng): void => {
  const pending = blockers(G, actor, action, target);
  if (pending.length === 0) return resolveAction(G, actor, action, target, rng);
  G.stage = { kind: 'block', actor, action, target, pending };
};

export const resolveAction = (G: CrownState, actor: string, action: ActionId, target: string | null, rng: Rng): void => {
  const fizzle = () => { G.log.push({ kind: 'fizzle', action }); endTurn(G, actor); };
  switch (action) {
    case 'stipend': return gain(G, actor, 1);
    case 'tribute': return gain(G, actor, 2);
    case 'tax': return gain(G, actor, 3);
    case 'usurp':
    case 'assassinate':
      if (target === null || !isAlive(G, target)) return fizzle();
      return loseInfluence(G, target, { k: 'turnEnd', actor }, rng);
    case 'plunder': {
      if (target === null || !isAlive(G, target)) return fizzle();
      const n = Math.min(2, nobleOf(G, target).coins);
      nobleOf(G, target).coins -= n;
      nobleOf(G, actor).coins += n;
      G.log.push({ kind: 'plunder', player: actor, target, n });
      return endTurn(G, actor);
    }
    case 'exchange': {
      const drawn = [G.deck.pop(), G.deck.pop()].filter((r): r is Role => r !== undefined);
      G.log.push({ kind: 'exchange', player: actor });
      G.stage = { kind: 'exchange', actor, drawn };
    }
  }
};

const gain = (G: CrownState, actor: string, n: number): void => {
  G.log.push({ kind: 'gain', player: actor, n: takeCoins(G, actor, n) });
  endTurn(G, actor);
};
