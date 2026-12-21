import type { NightMarketState } from '../types';

type Standing = Pick<NightMarketState, 'players' | 'stalls'>;

const stallsOwned = (G: Standing, id: string): number => G.stalls.filter((s) => s.owner === id).length;

// Most coins first; tie-break: more stalls owned.
export const rankPlayers = (G: Standing, ids: readonly string[]): string[] =>
  [...ids].sort(
    (a, b) =>
      (G.players[b]?.coins ?? 0) - (G.players[a]?.coins ?? 0) || stallsOwned(G, b) - stallsOwned(G, a),
  );

// Everyone tied with the leader on coins AND stalls shares the win.
export const findWinners = (G: Standing, ids: readonly string[]): string[] => {
  const [top] = rankPlayers(G, ids);
  if (top === undefined) return [];
  const coins = G.players[top]?.coins ?? 0;
  const stalls = stallsOwned(G, top);
  return ids.filter((id) => (G.players[id]?.coins ?? 0) === coins && stallsOwned(G, id) === stalls);
};
