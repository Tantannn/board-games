import type { EmbergateState, EmbergateView, Round } from './types';

/** Face-down cards stay hidden: a Copy has no card, and cards spent to seize are only counted. */
const publicRound = ({ extras, played, ...open }: Round): NonNullable<EmbergateView['round']> => ({
  ...open,
  extraCount: extras.length,
  played: played.map((x) => ({ ...x, card: x.faceUp ? x.card : null })),
});

/** Hides other players' hands, face-down cards and the court deck order. */
export const toView = (G: EmbergateState, playerID: string | null): EmbergateView => {
  const { hands, court, peek, round, discard, ...rest } = G;
  return {
    ...rest,
    discardSize: discard.length,
    handSizes: Object.fromEntries(Object.entries(hands).map(([id, h]) => [id, h.length])),
    myHand: playerID === null ? [] : (hands[playerID] ?? []),
    court: { deckSize: court.deck.length, row: court.row },
    round: round && publicRound(round),
    myPeek: playerID === null ? null : (peek[playerID] ?? null),
  };
};
