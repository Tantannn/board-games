import type { ReliquaryState, ReliquaryView } from './types';

export const toView = (G: ReliquaryState, playerID: string | null): ReliquaryView => {
  const { deck, hands, cash, sealedBids, ...rest } = G;
  const ids = Object.keys(cash);
  const over = G.stage.kind === 'over';
  return {
    ...rest,
    deckSize: deck.length,
    myHand: playerID === null ? [] : (hands[playerID] ?? []),
    handCounts: Object.fromEntries(ids.map((id) => [id, hands[id]?.length ?? 0])),
    cash: Object.fromEntries(ids.map((id) => [id, over || id === playerID ? (cash[id] ?? 0) : null])),
    myBid: playerID === null ? null : (sealedBids[playerID] ?? null),
  };
};
