import type { ActionKind, AmbId, DieKind, LeaderId, LoreId, Res, Suit } from './constants';

export interface ActionCard { readonly suit: Suit; readonly rank: number }
export type Mode = 'lead' | 'surpass' | 'copy' | 'pivot';

export interface Stack { fresh: number; dmg: number }
export interface Bld { owner: string; kind: 'city' | 'port'; dmg: boolean }
export interface Trophy { from: string; kind: 'ship' | 'city' | 'port' | 'agent' }

export interface PlayerState {
  power: number;
  ships: number;
  cities: number;
  ports: number;
  agents: number;
  /** Token counts, always equal to the tokens in `slots`. */
  res: Record<Res, number>;
  /** Resource slots 1-7 (see SLOT_KEYS); a token's slot sets its raid cost. */
  slots: (Res | null)[];
  /** Tokens to discard, first choice first, when a gain finds no open slot. */
  spare: Res[];
  unrest: Res[];
  captives: string[];
  trophies: Trophy[];
  guilds: string[];
  leader: LeaderId;
  lore: LoreId;
}

export interface Marker { amb: AmbId; value: readonly [number, number]; by: string }
export interface CourtSlot { card: string; agents: string[] }

export interface Turn {
  actor: string;
  mode: Mode;
  suit: Suit;
  pips: number;
  taxed: string[];
  used: string[];
  /** Actions taken so far this turn (Lattice Spies must come first). */
  acts: number;
  /** True once an action pip is spent: the Prelude is over. */
  pipped: boolean;
  /** A Weapon was spent: pips may be spent on Battle this turn. */
  weapon: boolean;
  /** Systems where a starport built a ship this turn, once per ship. */
  built: string[];
  /** Tokens spent in the Prelude; they reach the supply when it ends. */
  spent: Res[];
  /** Guild cards secured this turn: no Prelude abilities until the next one. */
  secured: string[];
}

export interface Played {
  player: string;
  mode: Mode;
  /** The real card; the view blanks it for face-down plays. */
  card: ActionCard;
  faceUp: boolean;
  seized: boolean;
}

export interface Round {
  leader: string;
  leadSuit: Suit | null;
  /** 0 once an ambition is declared on the lead card. */
  leadRank: number;
  queue: string[];
  seized: string | null;
  best: { player: string; rank: number } | null;
  played: Played[];
  /** Extra face-down cards spent to seize; they join the discard pile at round end. */
  extras: ActionCard[];
  /** An ambition was declared this round (Galactic Bards needs none yet). */
  declared: boolean;
  /** Union cards placed beside a played card; the holder draws that card back at round end. */
  unions: { holder: string; played: number; card: string }[];
}

export type Phase = 'play' | 'act' | 'over';
export type Vars = Readonly<Record<string, string | number>>;
export interface LogEvent { readonly key: string; readonly player: string | null; readonly vars: Vars }

export interface EmbergateState {
  chapter: number;
  phase: Phase;
  actor: string;
  /** Clusters (0..5) covered out of play; a path marker joins the two gates beside each. */
  oop: number[];
  initiative: string;
  p: Record<string, PlayerState>;
  fleet: Record<string, Record<string, Stack>>;
  blds: Record<string, Bld[]>;
  hands: Record<string, ActionCard[]>;
  /** Action discard pile (hidden from clients). */
  discard: ActionCard[];
  court: { deck: string[]; row: (CourtSlot | null)[]; discard: string[] };
  markers: Marker[];
  supply: Record<Res, number>;
  round: Round | null;
  turn: Turn | null;
  peek: Record<string, { target: string; cards: ActionCard[] } | undefined>;
  /** Consecutive passes of the Initiative; everyone passing ends the chapter. */
  passes: number;
  /** 2 players: the player without the Initiative may still swap their hand. */
  mulligan: boolean;
  log: LogEvent[];
}

/** What a client sees: hidden hands and the court deck are reduced to counts. */
export interface EmbergateView extends Omit<EmbergateState, 'hands' | 'court' | 'peek' | 'round' | 'discard'> {
  discardSize: number;
  handSizes: Record<string, number>;
  myHand: ActionCard[];
  court: { deckSize: number; row: (CourtSlot | null)[] };
  round: (Omit<Round, 'played' | 'extras'> & { extraCount: number; played: (Omit<Played, 'card'> & { card: ActionCard | null })[] }) | null;
  myPeek: { target: string; cards: ActionCard[] } | null;
}

export interface EmbergateResult { winners: string[]; scores: Record<string, number> }

/** Extras that go with declaring an ambition (each needs the matching leader or guild). */
export interface PlayOpts {
  seize?: number;
  declare?: AmbId;
  give?: string;
  gain?: Res;
  peek?: string;
  influence?: number[];
}

export interface EmbergateMoves {
  playCard: (idx: number, mode: Mode, opts?: PlayOpts) => void;
  pass: () => void;
  mulligan: () => void;
  act: (kind: ActionKind, params: unknown, pay?: { as: Res; with?: Res }) => void;
  ability: (id: string, params?: unknown) => void;
  /** Spends a Weapon (or a token a loyal guild lets stand in for one): pips may pay for Battle this turn. */
  arm: (from?: Res) => void;
  spare: (list: readonly Res[]) => void;
  endTurn: () => void;
}

export interface DiceCounts { skirmish: number; assault: number; raid: number }
export type { DieKind };
