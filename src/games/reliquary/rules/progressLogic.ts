import { CONCLAVES } from '../constants';

/** Conclaves still to finish, counting the current one. */
export const conclavesLeft = (conclave: number): number => Math.max(0, CONCLAVES - conclave + 1);

/** Upper bound on auctions to come: every card in hand or still in the deck (a 5th card ends a Conclave early). */
export const auctionsLeftMax = (handCounts: Readonly<Record<string, number>>, deckSize: number): number =>
  Object.values(handCounts).reduce((sum, n) => sum + n, deckSize);
