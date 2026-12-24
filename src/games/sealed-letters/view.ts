import { goalOf, seatOf } from './flow/round';
import type { SealedState, SealedView } from './types';

/** Other hands, the draw pile and the set-aside card stay on the server. */
export const toView = (G: SealedState, playerID: string | null): SealedView => {
  const { seats, deck, setAside: _aside, peeks, ...rest } = G;
  return {
    ...rest,
    goal: goalOf(G),
    deckSize: deck.length,
    seats: Object.fromEntries(Object.entries(seats).map(([id, s]) => [id, {
      handSize: s.hand.length, discards: s.discards, out: s.out, protectedUntilTurn: s.protectedUntilTurn,
    }])),
    myHand: playerID === null || seats[playerID] === undefined ? [] : seatOf(G, playerID).hand,
    myPeeks: peeks.filter((p) => p.viewer === playerID),
  };
};
