import type { VendorType } from './constants';
import type { TimerSettings } from './timer/timerLogic';

export type { VendorType };

// Glossary: a Stall is a numbered plot on the map; a vendor is a stall tile (the rulebook's "Stall Tile").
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
  /** null = open to the whole table: the first player to accept takes it. */
  to: string | null;
  give: Bundle;
  get: Bundle;
}

/** One transfer inside a multi-player deal. */
export interface DealLeg {
  from: string;
  to: string;
  give: Bundle;
}

/** A multi-player deal: executes atomically once every participant has accepted. */
export interface GroupDeal {
  id: number;
  proposer: string;
  legs: DealLeg[];
  accepted: string[];
}

export interface PlayerState {
  /** Secret: other players only see it at the end. */
  coins: number;
  /** Unplaced tiles: public. */
  vendors: VendorType[];
}

export type MarketStage = 'claim' | 'draw' | 'trade' | 'place';

export interface Draw {
  stalls: number[];
  vendors: VendorType[];
}

// Server stores events, not text: the client renders them in the viewer's language.
export type LogEvent =
  | { kind: 'dealt'; night: number; stalls: number; vendors: number; lead: string }
  | { kind: 'claimed'; night: number }
  | { kind: 'income'; night: number; amounts: Record<string, number> }
  | { kind: 'placed'; player: string; vendor: VendorType; stall: number }
  | { kind: 'deal'; a: string; b: string }
  | { kind: 'groupDeal'; players: string[] }
  | { kind: 'declined'; from: string; to: string }
  | { kind: 'left'; player: string };

export interface NightMarketState {
  night: number;
  stage: MarketStage;
  stalls: Stall[];
  players: Record<string, PlayerState>;
  vendorBag: VendorType[];
  /** Plot deeds not yet claimed (hidden). */
  plotDeck: number[];
  /** Claim stage: deeds each player was dealt (hidden), and who has already chosen. */
  dealt: Record<string, number[]>;
  picks: Record<string, number[]>;
  claimed: string[];
  /** Draw stage: tiles drawn facedown (hidden until everyone has drawn), in seat order from the Lead Merchant. */
  facedown: Record<string, VendorType[]>;
  drawOrder: string[];
  drawing: number;
  /** Lead Merchant: deals and places first; passes clockwise each night. */
  lead: string;
  /** Place stage: seats in building order and whose turn it is. */
  placeOrder: string[];
  placing: number;
  offers: TradeOffer[];
  deals: GroupDeal[];
  nextOfferId: number;
  ready: string[];
  log: LogEvent[];
  /** What each player kept and drew at the start of the current night. */
  lastDraw: Record<string, Draw>;
  timer: TimerSettings;
  /** Server epoch ms when the current phase's clock hits 0; null when the timer is off or the game is over. */
  phaseEndsAt: number | null;
  /** The deadline is re-armed once, when the table first opens: the room may have waited for players. */
  clockStarted: boolean;
  /** Players who quit: always count as Done, get no new deals, cannot win. */
  left: string[];
}

export interface PublicPlayer {
  /** null = hidden. */
  coins: number | null;
  vendors: VendorType[];
}

/** What a client sees: secrets (deck, dealt deeds, others' picks and coins) are stripped. */
export type NightMarketView = Omit<NightMarketState, 'players' | 'vendorBag' | 'plotDeck' | 'dealt' | 'picks' | 'facedown'> & {
  players: Record<string, PublicPlayer>;
  /** How many tiles each player holds facedown during the draw stage. */
  facedownCounts: Record<string, number>;
  /** Tiles still in the bag, by type (public: bag = all tiles minus those on the table). */
  bagCounts: Record<VendorType, number>;
  bagSize: number;
  plotDeckSize: number;
  /** My dealt deeds during the claim stage, and my confirmed choice (null = not chosen yet). */
  myDealt: number[];
  myPicks: number[] | null;
  /** How many deeds each player must keep this night. */
  keepCount: number;
};

// Client-side signatures of the moves in game.ts.
export interface NightMarketMoves {
  drawTiles: () => void;
  keepPlots: (plots: number[]) => void;
  proposeTrade: (to: string | null, give: Bundle, get: Bundle) => void;
  proposeDeal: (legs: DealLeg[]) => void;
  respondDeal: (id: number, accept: boolean) => void;
  cancelOffer: (id: number) => void;
  respondOffer: (id: number, accept: boolean) => void;
  placeVendor: (stall: number, vendor: VendorType) => void;
  finishPlacing: () => void;
  setReady: (ready: boolean) => void;
  timeUp: () => void;
  startClock: () => void;
  quit: () => void;
}

export interface NightMarketResult {
  winners: string[];
  coins: Record<string, number>;
}
