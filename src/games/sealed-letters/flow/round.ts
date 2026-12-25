import { FACEUP_IN_DUEL, VALUES, type CardId } from '../constants';
import { buildDeck, tokensToWin } from '../rules/deckLogic';
import type { RoundSummary, Seat, SealedState } from '../types';

export interface Rng { Shuffle: <T>(items: T[]) => T[]; Die: (spots: number) => number }

export const seatOf = (G: SealedState, id: string): Seat => {
  const s = G.seats[id];
  if (!s) throw new Error(`no seat ${id}`);
  return s;
};

export const activeIds = (G: SealedState): string[] => G.order.filter((id) => !seatOf(G, id).out);

export const goalOf = (G: SealedState): number => tokensToWin(G.edition, G.order.length);

const nextActive = (G: SealedState, from: string): string => {
  const i = G.order.indexOf(from);
  for (let step = 1; step <= G.order.length; step += 1) {
    const id = G.order[(i + step) % G.order.length] as string;
    if (!seatOf(G, id).out) return id;
  }
  return from;
};

/** Puts a card on a player's discard pile; a Spy marks them for the end-of-round bonus. */
export const discardCard = (G: SealedState, id: string, card: CardId): void => {
  const seat = seatOf(G, id);
  seat.discards.push(card);
  if (card === 'spy') seat.spy = true;
};

export const eliminate = (G: SealedState, id: string): void => {
  const seat = seatOf(G, id);
  const first = seat.hand[0];
  seat.discards.push(...seat.hand);
  seat.hand = [];
  seat.out = true;
  if (first !== undefined) G.log.push({ kind: 'out', player: id, card: first });
};

const beginTurn = (G: SealedState, actor: string): void => {
  const seat = seatOf(G, actor);
  seat.protectedUntilTurn = false;
  seat.hand.push(G.deck.pop() as CardId);
  G.stage = { kind: 'turn', actor };
};

export const startRound = (G: SealedState, rng: Rng, first: string): void => {
  G.round += 1;
  G.deck = rng.Shuffle(buildDeck(G.edition));
  G.setAside = G.deck.pop() ?? null;
  G.faceUp = G.order.length === 2 ? Array.from({ length: FACEUP_IN_DUEL }, () => G.deck.pop() as CardId) : [];
  for (const id of G.order) {
    G.seats[id] = { hand: [G.deck.pop() as CardId], discards: [], out: false, protectedUntilTurn: false, spy: false };
  }
  G.peeks = [];
  G.summary = null;
  G.log.push({ kind: 'round', round: G.round, first });
  beginTurn(G, first);
};

const sumDiscards = (G: SealedState, id: string): number => seatOf(G, id).discards.reduce((n, c) => n + VALUES[G.edition][c], 0);

const settleRound = (G: SealedState, reason: RoundSummary['reason']): void => {
  const active = activeIds(G);
  const hands: Record<string, CardId> = {};
  let winners = active;
  if (reason === 'showdown') {
    G.log.push({ kind: 'showdown' });
    for (const id of active) hands[id] = seatOf(G, id).hand[0] as CardId;
    const value = VALUES[G.edition];
    const best = Math.max(...active.map((id) => value[hands[id] as CardId]));
    winners = active.filter((id) => value[hands[id] as CardId] === best);
    if (G.edition === 'classic' && winners.length > 1) {
      const top = Math.max(...winners.map((id) => sumDiscards(G, id)));
      winners = winners.filter((id) => sumDiscards(G, id) === top);
    }
  }
  for (const id of winners) {
    G.tokens[id] = (G.tokens[id] ?? 0) + 1;
    G.log.push({ kind: 'token', player: id, why: 'round' });
  }
  const spies = active.filter((id) => seatOf(G, id).spy);
  const spyBonus = spies.length === 1 ? (spies[0] as string) : null;
  if (spyBonus !== null) {
    G.tokens[spyBonus] = (G.tokens[spyBonus] ?? 0) + 1;
    G.log.push({ kind: 'token', player: spyBonus, why: 'spy' });
  }
  G.summary = { round: G.round, winners, reason, hands, spyBonus };
  const goal = goalOf(G);
  const reached = G.order.filter((id) => (G.tokens[id] ?? 0) >= goal);
  if (reached.length === 0) {
    G.stage = { kind: 'roundOver' };
    return;
  }
  const top = Math.max(...reached.map((id) => G.tokens[id] ?? 0));
  for (const id of reached.filter((x) => (G.tokens[x] ?? 0) === top)) G.log.push({ kind: 'win', player: id });
  G.stage = { kind: 'over' };
};

/** Ends the turn: last player standing, showdown on an empty deck, or the next player draws. */
export const finishTurn = (G: SealedState, actor: string): void => {
  if (activeIds(G).length <= 1) return settleRound(G, 'lastStanding');
  if (G.deck.length === 0) return settleRound(G, 'showdown');
  beginTurn(G, nextActive(G, actor));
  return undefined;
};

export const gameWinners = (G: SealedState): string[] => {
  const goal = goalOf(G);
  const reached = G.order.filter((id) => (G.tokens[id] ?? 0) >= goal);
  const top = Math.max(0, ...reached.map((id) => G.tokens[id] ?? 0));
  return reached.filter((id) => (G.tokens[id] ?? 0) === top);
};

export const createGame = (order: readonly string[], edition: SealedState['edition'], rng: Rng): SealedState => {
  const G: SealedState = {
    edition, order: [...order], seats: {}, tokens: Object.fromEntries(order.map((id) => [id, 0])),
    deck: [], setAside: null, faceUp: [], round: 0, stage: { kind: 'over' }, peeks: [], summary: null, log: [],
  };
  startRound(G, rng, order[rng.Die(order.length) - 1] as string);
  return G;
};
