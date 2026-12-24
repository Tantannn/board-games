import type { EmbergateState, EmbergateView } from './types';

/** Hides other players' hands, face-down cards and the court deck order. */
export const toView = (G: EmbergateState, playerID: string | null): EmbergateView => {
  const { hands, court, peek, round, discard, ...rest } = G;
  return {
    ...rest,
    discardSize: discard.length,
    handSizes: Object.fromEntries(Object.entries(hands).map(([id, h]) => [id, h.length])),
    myHand: playerID === null ? [] : (hands[playerID] ?? []),
    court: { deckSize: court.deck.length, row: court.row },
    round: round && { ...round, played: round.played.map((x) => ({ ...x, card: x.faceUp ? x.card : null })) },
    myPeek: playerID === null ? null : (peek[playerID] ?? null),
  };
};
