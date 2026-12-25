import { keepFor } from './flow/nightFlow';
import { VENDOR_TYPES } from './constants';
import type { NightMarketState, NightMarketView, PublicPlayer, VendorType } from './types';
import { NIGHTS } from './constants';

/** Strips secrets. Coins are revealed to everyone once the game is over. */
export const toView = (G: NightMarketState, playerID: string | null, numPlayers: number): NightMarketView => {
  const { players, vendorBag, plotDeck, dealt, picks, facedown, ...rest } = G;
  const over = G.night > NIGHTS;
  const me = playerID ?? '';
  const publicPlayers: Record<string, PublicPlayer> = Object.fromEntries(
    Object.entries(players).map(([id, p]) => [id, { vendors: p.vendors, coins: over || id === me ? p.coins : null }]),
  );
  // Facedown tiles still count as in the bag, or the change would name the tiles just drawn.
  const unseen = [...vendorBag, ...Object.values(facedown).flat()];
  const bagCounts = Object.fromEntries(
    VENDOR_TYPES.map((v) => [v, unseen.filter((x) => x === v).length]),
  ) as Record<VendorType, number>;
  return {
    ...rest,
    players: publicPlayers,
    bagCounts,
    facedownCounts: Object.fromEntries(Object.entries(facedown).map(([id, v]) => [id, v.length])),
    bagSize: vendorBag.length,
    plotDeckSize: plotDeck.length,
    myDealt: dealt[me] ?? [],
    myPicks: picks[me] ?? null,
    keepCount: keepFor(G, numPlayers, me),
  };
};
