import type { Disc } from './constants';

export interface StackDisc { kind: Disc; up: boolean }

export interface Gardener {
  /** Discs still owned and not on the mat. Their count plus the stack is the gardener's life total. */
  hand: Disc[];
  /** Placed discs, bottom first (the last entry is on top). */
  stack: StackDisc[];
  points: number;
  out: boolean;
  passed: boolean;
}

export type Stage =
  /** Every gardener secretly lays a first disc; the round's first player lays theirs last. */
  | { kind: 'place'; first: string; pending: string[] }
  | { kind: 'turn'; actor: string }
  | { kind: 'bidding'; actor: string; bid: number; bidder: string }
  | { kind: 'flip'; challenger: string; bid: number }
  /** The challenger hit their own thorn and picks which disc to lose. */
  | { kind: 'discard'; who: string }
  /** The challenger was eliminated by their own thorn and names the next first player. */
  | { kind: 'chooseFirst'; who: string }
  | { kind: 'over'; winner: string };

export type LogEvent =
  | { kind: 'round'; first: string }
  | { kind: 'place'; player: string }
  | { kind: 'open'; player: string; bid: number }
  | { kind: 'raise'; player: string; bid: number }
  | { kind: 'pass'; player: string }
  | { kind: 'challenger'; player: string; bid: number }
  | { kind: 'flip'; player: string; owner: string; disc: Disc }
  | { kind: 'success'; player: string }
  | { kind: 'fail'; player: string; owner: string }
  | { kind: 'lose'; player: string }
  | { kind: 'out'; player: string }
  | { kind: 'win'; player: string };

export interface BloomState {
  order: string[];
  gardeners: Record<string, Gardener>;
  stage: Stage;
  log: LogEvent[];
}

export interface PublicDisc { kind: Disc | null; up: boolean }

export interface PublicGardener {
  handCount: number;
  /** Only the owner's own hand; empty for everyone else. */
  hand: Disc[];
  stack: PublicDisc[];
  points: number;
  out: boolean;
  passed: boolean;
}

/** Face-down discs and other gardeners' hands are hidden. */
export type BloomView = Omit<BloomState, 'gardeners'> & { gardeners: Record<string, PublicGardener> };

export interface BloomMoves {
  place: (kind: Disc) => void;
  bid: (n: number) => void;
  pass: () => void;
  flip: (ownerId: string) => void;
  discard: (kind: Disc) => void;
  chooseFirst: (id: string) => void;
}

export interface BloomResult { winners: string[]; scores: Record<string, number> }
