import type { MegaState, MegaView } from './types';

/** Hides other players' hands and choices, the discard pile and tucked cards. */
export const toView = (G: MegaState, playerID: string | null): MegaView => {
  const { hands, choices, discard, tucked, ...rest } = G;
  const me = playerID ?? '';
  const mayBrowse = G.phase === 'over' || G.reviving.includes(me);
  return {
    ...rest,
    myHand: hands[me] ?? [],
    myChoice: choices[me] ?? null,
    ready: Object.fromEntries(G.seats.map((id) => [id, choices[id] != null])),
    handSize: Object.fromEntries(G.seats.map((id) => [id, hands[id]?.length ?? 0])),
    discardPile: mayBrowse ? discard : [],
    discardSize: discard.length,
  };
};
