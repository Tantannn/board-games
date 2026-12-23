import type { CargoId, SpotId } from './constants';

export interface Share { cargo: CargoId; mortgaged: boolean }

export interface Ship {
  cargo: CargoId;
  space: number;
  status: 'sailing' | 'dock' | 'hangar';
  /** 0..2 = berth A..C once docked or crashed. */
  berth: number | null;
  crew: (string | null)[];
  plundered: boolean;
}

export interface Bid { player: string; amount: number }

export type Stage =
  | { kind: 'auction'; actor: string; high: Bid | null; passed: string[] }
  // The auction winner is short on cash and chooses which shares to mortgage.
  | { kind: 'pay'; actor: string; price: number }
  | { kind: 'buy'; actor: string }
  | { kind: 'load'; actor: string }
  | { kind: 'place'; actor: string; queue: string[] }
  | { kind: 'roll'; actor: string }
  | { kind: 'board'; actor: string; queue: string[] }
  | { kind: 'navigate'; actor: string; queue: ('navJunior' | 'navChief')[] }
  | { kind: 'plunder'; actor: string }
  | { kind: 'over' };

export type PayReason = 'crew' | 'corsair' | 'dock' | 'hangar' | 'claim';

export type LogEvent =
  | { kind: 'run'; run: number; first: string }
  | { kind: 'bid'; player: string; amount: number }
  | { kind: 'pass'; player: string }
  | { kind: 'admiral'; player: string; price: number }
  | { kind: 'buy'; player: string; cargo: CargoId; price: number }
  | { kind: 'load'; player: string; cargos: CargoId[]; starts: number[] }
  | { kind: 'placeShip'; player: string; cargo: CargoId; cost: number }
  | { kind: 'placeSpot'; player: string; spot: SpotId; cost: number }
  | { kind: 'skip'; player: string }
  | { kind: 'roll'; rolls: { cargo: CargoId; die: number }[] }
  | { kind: 'boarded'; player: string; cargo: CargoId }
  | { kind: 'navigate'; player: string; cargo: CargoId; delta: number }
  | { kind: 'arrive'; cargo: CargoId; to: 'dock' | 'hangar'; berth: number }
  | { kind: 'plunder'; player: string; cargo: CargoId }
  | { kind: 'pay'; player: string; amount: number; reason: PayReason }
  | { kind: 'rise'; cargo: CargoId; value: number }
  | { kind: 'mortgage'; player: string; cargo: CargoId }
  | { kind: 'redeem'; player: string; cargo: CargoId };

export interface CloudportState {
  run: number;
  step: number;
  admiral: string;
  cash: Record<string, number>;
  shares: Record<string, Share[]>;
  bank: Record<CargoId, number>;
  track: Record<CargoId, number>;
  ships: Ship[];
  spots: Record<SpotId, string | null>;
  agents: Record<string, number>;
  stage: Stage;
  log: LogEvent[];
}

/** What a client sees: other players' cash and unmortgaged shares are hidden until the game ends. */
export type CloudportView = Omit<CloudportState, 'cash' | 'shares'> & {
  cash: Record<string, number | null>;
  hiddenShares: Record<string, number>;
  mortgaged: Record<string, CargoId[]>;
  myShares: Share[];
  allShares: Record<string, Share[]> | null;
};

export interface NavShift { ship: number; delta: number }

export interface CloudportMoves {
  bid: (amount: number) => void;
  pass: () => void;
  buyShare: (cargo: CargoId | null) => void;
  load: (cargos: CargoId[], starts: number[]) => void;
  placeShip: (ship: number) => void;
  placeSpot: (spot: SpotId) => void;
  skipPlace: () => void;
  roll: () => void;
  boardShip: (ship: number | null) => void;
  navigate: (shifts: NavShift[]) => void;
  plunder: (ship: number, to: 'dock' | 'hangar') => void;
  mortgage: (shareIndex: number) => void;
  redeem: (shareIndex: number) => void;
}

export interface CloudportResult {
  winners: string[];
  scores: Record<string, number>;
}
