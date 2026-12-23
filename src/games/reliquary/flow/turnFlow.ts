import { CARDS } from '../rules/cards';
import { CLOSE_AT, CONCLAVES, DEAL, WORKSHOP_IDS } from '../constants';
import { leftOf } from '../rules/seatLogic';
import { artifactValue, emptyRow, prestigeRow, rankWorkshops } from '../rules/valuationLogic';
import type { ReliquaryState } from '../types';

const hasCards = (G: ReliquaryState, id: string): boolean => (G.hands[id]?.length ?? 0) > 0;

export const startConclave = (G: ReliquaryState, seats: readonly string[], starter: string): void => {
  const n = DEAL[seats.length]?.[G.conclave - 1] ?? 0;
  for (const id of seats) G.hands[id]?.push(...G.deck.splice(0, n));
  G.log.push({ kind: 'conclave', n: G.conclave });
  const actor = [starter, ...leftOf(seats, starter)].find((id) => hasCards(G, id));
  if (actor === undefined) return endConclave(G, seats, starter, null);
  G.stage = { kind: 'play', actor };
};

const payOut = (G: ReliquaryState, seats: readonly string[]): void => {
  for (const id of seats) {
    const amount = (G.won[id] ?? []).reduce((sum, c) => {
      const card = CARDS[c];
      return card ? sum + artifactValue(G.board, card.workshop) : sum;
    }, 0);
    G.cash[id] = (G.cash[id] ?? 0) + amount;
    G.won[id] = [];
    G.log.push({ kind: 'payout', player: id, amount });
  }
};

/** Ranks the Workshops, pays for Artifacts, then deals the next Conclave or ends the game. */
export const endConclave = (
  G: ReliquaryState, seats: readonly string[], closer: string, workshop: (typeof WORKSHOP_IDS)[number] | null,
): void => {
  G.log.push({ kind: 'closed', workshop });
  G.board.push(prestigeRow(G.played));
  rankWorkshops(G.played).forEach((w) =>
    G.log.push({ kind: 'ranked', workshop: w, tokens: G.board.at(-1)?.[w] ?? 0 }));
  payOut(G, seats);
  G.played = emptyRow();
  if (G.conclave === CONCLAVES) {
    G.stage = { kind: 'over' };
    return;
  }
  G.conclave += 1;
  startConclave(G, seats, leftOf(seats, closer)[0] ?? closer);
};

export const passTurn = (G: ReliquaryState, seats: readonly string[], from: string): void => {
  const actor = leftOf(seats, from).find((id) => hasCards(G, id));
  if (actor === undefined) return endConclave(G, seats, from, null);
  G.stage = { kind: 'play', actor };
};

/** Counts a revealed card. True when it was the 5th of its Workshop and the Conclave has ended. */
export const countCard = (G: ReliquaryState, seats: readonly string[], player: string, card: number): boolean => {
  const def = CARDS[card];
  if (!def) return false;
  G.played[def.workshop] += 1;
  if (G.played[def.workshop] < CLOSE_AT) return false;
  endConclave(G, seats, player, def.workshop);
  return true;
};
