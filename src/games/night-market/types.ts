export type VendorType =
  | 'noodles' | 'tea' | 'skewers' | 'dumplings'
  | 'lanterns' | 'fruit' | 'toys' | 'jewelry';

export interface Stall {
  owner: string | null;
  vendor: VendorType | null;
}

export interface Bundle {
  stalls: number[];
  vendors: VendorType[];
  coins: number;
}

export interface TradeOffer {
  id: number;
  from: string;
  to: string;
  give: Bundle;
  get: Bundle;
}

export interface PlayerState {
  coins: number;
  vendors: VendorType[];
}

export type MarketStage = 'trade' | 'place';

export interface NightMarketState {
  night: number;
  stage: MarketStage;
  stalls: Stall[];
  players: Record<string, PlayerState>;
  vendorBag: VendorType[];
  offers: TradeOffer[];
  nextOfferId: number;
  ready: string[];
  log: string[];
}

// Client-side signatures of the moves in game.ts.
export interface NightMarketMoves {
  proposeTrade: (to: string | null, give: Bundle, get: Bundle) => void;
  cancelOffer: (id: number) => void;
  respondOffer: (id: number, accept: boolean) => void;
  placeVendor: (stall: number, vendor: VendorType) => void;
  toggleReady: () => void;
}
