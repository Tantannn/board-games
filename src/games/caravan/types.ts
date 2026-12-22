import type { SetbackId, TileId } from './constants';

export interface Seals {
  up: number[];
  down: number[];
}

export type ScoreKey =
  | 'brokers' | 'patrons' | 'camels' | 'routes' | 'gold' | 'craft'
  | 'landmarkVariety' | 'landmarkSets' | 'sealTotal' | 'floor';

export interface ScoreLine { readonly key: ScoreKey; readonly points: number }

export interface SeasonReport {
  readonly season: number;
  readonly lines: Readonly<Record<string, readonly ScoreLine[]>>;
  readonly scores: Readonly<Record<string, number>>;
}

export interface Bid { readonly player: string; readonly seal: number }

export type Stage =
  | { kind: 'turn'; actor: string }
  | {
    kind: 'auction'; trigger: string; voluntary: boolean;
    order: string[]; step: number; high: Bid | null;
  }
  // `queue[0]` needs `actor` to choose which tiles to discard; `from` is who the turn passes after.
  | { kind: 'setback'; actor: string; queue: SetbackId[]; from: string }
  | { kind: 'over' };

export type LogEvent =
  | { kind: 'seasonStart'; season: number; first: string }
  | { kind: 'draw'; player: string; tile: TileId }
  | { kind: 'bell'; player: string; slot: number; of: number }
  | { kind: 'ring'; player: string }
  | { kind: 'bid'; player: string; seal: number }
  | { kind: 'pass'; player: string }
  | { kind: 'won'; player: string; seal: number; tiles: number }
  | { kind: 'noSale' }
  | { kind: 'broker'; player: string; tiles: TileId[] }
  | { kind: 'setback'; player: string; tile: SetbackId; lost: number }
  | { kind: 'trackFull' }
  | { kind: 'seasonEnd'; season: number }
  | { kind: 'stuck' };

export interface CaravanState {
  season: number;
  trackSize: number;
  bells: number;
  bag: TileId[];
  market: TileId[];
  center: number;
  seals: Record<string, Seals>;
  tableau: Record<string, TileId[]>;
  score: Record<string, number>;
  stage: Stage;
  reports: SeasonReport[];
  log: LogEvent[];
}

/** What a client sees: the bag is hidden and other players' facedown seals are counted, not shown. */
export type CaravanView = Omit<CaravanState, 'bag' | 'seals'> & {
  bagSize: number;
  up: Record<string, number[]>;
  downCount: Record<string, number>;
  myDown: number[];
};

export interface CaravanMoves {
  draw: () => void;
  ringBell: () => void;
  useBroker: (marketIndexes: number[]) => void;
  bid: (seal: number) => void;
  pass: () => void;
  chooseDiscards: (tiles: TileId[]) => void;
}

export interface CaravanResult {
  winners: string[];
  scores: Record<string, number>;
}
