import type { VendorType } from './constants';
import type { TimerSettings } from './timer/timerLogic';

export type { VendorType };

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

export interface Draw {
  stalls: number[];
  vendors: VendorType[];
}

// Server stores events, not text: the client renders them in the viewer's language.
export type LogEvent =
  | { kind: 'dealt'; night: number; stalls: number; vendors: number }
  | { kind: 'income'; night: number; amounts: Record<string, number> }
  | { kind: 'deal'; a: string; b: string }
  | { kind: 'declined'; from: string; to: string }
  | { kind: 'left'; player: string };

export interface NightMarketState {
  night: number;
  stage: MarketStage;
  stalls: Stall[];
  players: Record<string, PlayerState>;
  vendorBag: VendorType[];
  offers: TradeOffer[];
  nextOfferId: number;
  ready: string[];
  log: LogEvent[];
  /** What each player drew at the start of the current night. */
  lastDraw: Record<string, Draw>;
  /** Stalls filled during the current place phase: still undoable until the night is scored. */
  placedTonight: number[];
  timer: TimerSettings;
  /** Server epoch ms when the current phase's clock hits 0; null when the timer is off or the game is over. */
  phaseEndsAt: number | null;
  /** Players who quit: always count as Done, get no new deals, cannot win. */
  left: string[];
}

// Client-side signatures of the moves in game.ts.
export interface NightMarketMoves {
  proposeTrade: (to: string | null, give: Bundle, get: Bundle) => void;
  cancelOffer: (id: number) => void;
  respondOffer: (id: number, accept: boolean) => void;
  placeVendor: (stall: number, vendor: VendorType) => void;
  takeBackVendor: (stall: number) => void;
  setReady: (ready: boolean) => void;
  timeUp: () => void;
  quit: () => void;
}
