import type { ResourceId, Side } from './constants';

export type CardColor = 'brown' | 'grey' | 'blue' | 'yellow' | 'red' | 'green' | 'purple';
export type ResearchSymbol = 'astrophysics' | 'cybernetics' | 'xenobiology';
export type Tallied = CardColor | 'stage' | 'attrition';

export interface Cost {
  readonly credits: number;
  readonly resources: Readonly<Partial<Record<ResourceId, number>>>;
}

export type CardEffect =
  | { readonly kind: 'produce'; readonly options: readonly ResourceId[]; readonly amount: number; readonly tradeable: boolean }
  | { readonly kind: 'prestige'; readonly n: number }
  | { readonly kind: 'credits'; readonly n: number }
  | { readonly kind: 'discount'; readonly group: 'raw' | 'refined'; readonly sides: readonly Side[] }
  | { readonly kind: 'fleet'; readonly n: number }
  | { readonly kind: 'research'; readonly symbol: ResearchSymbol | 'wild' }
  // Credits paid when built, Prestige counted at game end, per matching card in the scope.
  | { readonly kind: 'tally'; readonly count: readonly Tallied[]; readonly scope: 'self' | 'around' | 'neighbors'; readonly credits: number; readonly prestige: number };

export interface CardDef {
  readonly id: string;
  readonly name: string;
  readonly color: CardColor;
  readonly epoch: 1 | 2 | 3;
  /** Player counts at which each copy joins the deck (empty for Syndicate cards). */
  readonly copies: readonly number[];
  readonly cost: Cost;
  readonly chainFrom: readonly string[];
  readonly effect: CardEffect;
}

export interface StageEffect {
  readonly prestige?: number;
  readonly fleet?: number;
  readonly credits?: number;
  readonly wild?: 'raw' | 'refined' | 'research';
  /** Once per Epoch, build one module free. */
  readonly freePerEpoch?: boolean;
  /** Buy raw materials from both neighbors for 1 Credit. */
  readonly rawDiscount?: boolean;
  /** Play the 7th card of each Epoch. */
  readonly seventh?: boolean;
  /** Build one discarded module free, right now. */
  readonly revive?: boolean;
  /** At game end, copy one Syndicate card of a neighbor. */
  readonly copyPurple?: boolean;
}

export interface StageDef { readonly cost: Cost; readonly effect: StageEffect }

export interface MegastructureDef {
  readonly number: number;
  readonly start: ResourceId;
  readonly sides: Readonly<Record<'A' | 'B', readonly StageDef[]>>;
}

export type Action = 'build' | 'stage' | 'scrap' | 'free';

/** A face-down choice, resolved once every player has picked. */
export interface Choice {
  readonly card: string;
  readonly action: Action;
  /** Credits paid to [left, right] neighbor. */
  readonly pay: readonly [number, number];
  /** Credits paid to the bank (printed credit cost). */
  readonly fee: number;
}

export type LogEvent =
  | { kind: 'epoch'; epoch: number }
  | { kind: 'turn'; turn: number }
  | { kind: 'build'; player: string; card: string; free: boolean }
  | { kind: 'stage'; player: string; stage: number }
  | { kind: 'scrap'; player: string }
  | { kind: 'trade'; player: string; to: string; amount: number }
  | { kind: 'earn'; player: string; amount: number }
  | { kind: 'revive'; player: string; card: string }
  | { kind: 'seventh'; player: string }
  | { kind: 'conflict'; player: string; against: string; result: 'win' | 'lose'; value: number };

export interface MegaState {
  epoch: 1 | 2 | 3;
  /** 1..6 (7 for players with the Bio-Dome 7th-card stage). */
  turn: number;
  seats: string[];
  side: 'A' | 'B';
  /** Megastructure number (1..7) per player. */
  board: Record<string, number>;
  credits: Record<string, number>;
  city: Record<string, string[]>;
  stages: Record<string, number>;
  /** Cards tucked under stages, hidden from others. */
  tucked: Record<string, string[]>;
  hands: Record<string, string[]>;
  choices: Record<string, Choice | null>;
  discard: string[];
  victory: Record<string, number[]>;
  attrition: Record<string, number>;
  freeUsed: Record<string, boolean>;
  /** Players who still have to pick a discarded module to build free. */
  reviving: string[];
  phase: 'play' | 'over';
  log: LogEvent[];
}

/** What a client sees: only its own hand and choice; the discard pile and tucked cards are hidden. */
export type MegaView = Omit<MegaState, 'hands' | 'choices' | 'discard' | 'tucked'> & {
  myHand: string[];
  myChoice: Choice | null;
  ready: Record<string, boolean>;
  handSize: Record<string, number>;
  /** Visible only to a player who may pick from it right now. */
  discardPile: string[];
  discardSize: number;
};

export interface MegaMoves {
  choose: (card: string, action: Action, plan: number) => void;
  retract: () => void;
  revive: (card: string | null) => void;
}

export interface MegaResult {
  winners: string[];
  scores: Record<string, ScoreSheet>;
}

export interface ScoreSheet {
  conflict: number;
  treasury: number;
  stages: number;
  civic: number;
  logistics: number;
  syndicate: number;
  research: number;
  total: number;
  credits: number;
}
