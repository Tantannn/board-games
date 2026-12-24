import type { CardId, Edition } from './constants';

export interface Seat {
  hand: CardId[];
  /** Cards played or discarded this round, oldest first. */
  discards: CardId[];
  out: boolean;
  /** Handmaid: immune until the start of this player's next turn. */
  protectedUntilTurn: boolean;
  /** Played or discarded a Spy this round. */
  spy: boolean;
}

export type Stage =
  | { kind: 'turn'; actor: string }
  /** Chancellor: `actor` holds 3 cards and keeps 1; the rest go under the deck. */
  | { kind: 'chancellor'; actor: string }
  | { kind: 'roundOver' }
  | { kind: 'over' };

export interface RoundSummary {
  readonly round: number;
  readonly winners: string[];
  readonly reason: 'lastStanding' | 'showdown';
  /** Cards revealed at a showdown. */
  readonly hands: Record<string, CardId>;
  readonly spyBonus: string | null;
}

/** What a player learned in private: Priest, or a Baron tie. */
export interface Peek { readonly viewer: string; readonly target: string; readonly card: CardId }

export type LogEvent =
  | { kind: 'round'; round: number; first: string }
  | { kind: 'play'; player: string; card: CardId; target: string | null; guess: CardId | null }
  | { kind: 'noEffect'; card: CardId }
  | { kind: 'guardHit'; target: string; guess: CardId }
  | { kind: 'guardMiss'; target: string; guess: CardId }
  | { kind: 'peek'; player: string; target: string }
  | { kind: 'baron'; player: string; target: string; loser: string | null }
  | { kind: 'protected'; player: string }
  | { kind: 'prince'; target: string; discarded: CardId }
  | { kind: 'swap'; player: string; target: string }
  | { kind: 'chancellor'; player: string }
  | { kind: 'out'; player: string; card: CardId }
  | { kind: 'token'; player: string; why: 'round' | 'spy' }
  | { kind: 'showdown' }
  | { kind: 'win'; player: string };

export interface SealedState {
  edition: Edition;
  order: string[];
  seats: Record<string, Seat>;
  tokens: Record<string, number>;
  /** Top of the draw pile is the END of the array; index 0 is the bottom. */
  deck: CardId[];
  setAside: CardId | null;
  faceUp: CardId[];
  round: number;
  stage: Stage;
  peeks: Peek[];
  summary: RoundSummary | null;
  log: LogEvent[];
}

export interface PublicSeat { handSize: number; discards: CardId[]; out: boolean; protectedUntilTurn: boolean }

export type SealedView = Omit<SealedState, 'seats' | 'deck' | 'setAside' | 'peeks'> & {
  seats: Record<string, PublicSeat>;
  deckSize: number;
  myHand: CardId[];
  /** Only what this player learned in private. */
  myPeeks: Peek[];
  goal: number;
};

export interface SealedMoves {
  play: (index: number, target?: string, guess?: CardId) => void;
  chancellor: (keep: number, bottom: number[]) => void;
  nextRound: () => void;
}

export interface SealedResult { winners: string[]; scores: Record<string, number> }
