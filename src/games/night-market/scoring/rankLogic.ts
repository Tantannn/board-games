import type { NightMarketState } from '../types';

type Standing = Pick<NightMarketState, 'players' | 'stalls'>;

const built = (G: Standing, id: string): number => G.stalls.filter((s) => s.owner === id && s.vendor !== null).length;
const plots = (G: Standing, id: string): number => G.stalls.filter((s) => s.owner === id).length;
const coinsOf = (G: Standing, id: string): number => G.players[id]?.coins ?? 0;

// Most coins; then most built stalls on the board; then most plots owned.
export const rankPlayers = (G: Standing, ids: readonly string[]): string[] =>
  [...ids].sort(
    (a, b) => coinsOf(G, b) - coinsOf(G, a) || built(G, b) - built(G, a) || plots(G, b) - plots(G, a),
  );

// Everyone tied with the leader on all three shares the win.
export const findWinners = (G: Standing, ids: readonly string[]): string[] => {
  const [top] = rankPlayers(G, ids);
  if (top === undefined) return [];
  return ids.filter((id) =>
    coinsOf(G, id) === coinsOf(G, top) && built(G, id) === built(G, top) && plots(G, id) === plots(G, top));
};
