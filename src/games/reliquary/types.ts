import type { WorkshopId } from './constants';

export interface Bid { player: string; amount: number }

interface Lot { seller: string; cards: number[] }

export type Stage =
  | { kind: 'play'; actor: string }
  // `seller` played a Paired Lot card; `queue[0]` may add a second card.
  | { kind: 'pairing'; seller: string; card: number; queue: string[] }
  | (Lot & { kind: 'open'; high: Bid | null; passed: string[] })
  | (Lot & { kind: 'single'; high: Bid | null; queue: string[] })
  | (Lot & { kind: 'sealed'; waiting: string[] })
  | (Lot & { kind: 'price' })
  | (Lot & { kind: 'offer'; price: number; queue: string[] })
  | { kind: 'over' };

export type Row = Record<WorkshopId, number>;

export type LogEvent =
  | { kind: 'conclave'; n: number }
  | { kind: 'play'; player: string; card: number }
  | { kind: 'pair'; player: string; card: number }
  | { kind: 'price'; player: string; amount: number }
  | { kind: 'bid'; player: string; amount: number }
  | { kind: 'pass'; player: string }
  | { kind: 'sealed'; player: string; amount: number }
  | { kind: 'sold'; player: string; seller: string; price: number; cards: number[] }
  | { kind: 'closed'; workshop: WorkshopId | null }
  | { kind: 'ranked'; workshop: WorkshopId; tokens: number }
  | { kind: 'payout'; player: string; amount: number };

export interface ReliquaryState {
  conclave: number;
  deck: number[];
  hands: Record<string, number[]>;
  cash: Record<string, number>;
  won: Record<string, number[]>;
  /** Cards played per Workshop this Conclave. */
  played: Row;
  /** Prestige tokens, one row per finished Conclave. */
  board: Row[];
  sealedBids: Record<string, number>;
  stage: Stage;
  log: LogEvent[];
}

/** What a client sees: the deck, other hands, other cash and unrevealed bids are hidden. */
export type ReliquaryView = Omit<ReliquaryState, 'deck' | 'hands' | 'cash' | 'sealedBids'> & {
  deckSize: number;
  myHand: number[];
  handCounts: Record<string, number>;
  cash: Record<string, number | null>;
  myBid: number | null;
};

export interface ReliquaryMoves {
  play: (handIndex: number) => void;
  pair: (handIndex: number | null) => void;
  setPrice: (amount: number) => void;
  bid: (amount: number) => void;
  pass: () => void;
  buy: () => void;
}

export interface ReliquaryResult {
  winners: string[];
  scores: Record<string, number>;
}
