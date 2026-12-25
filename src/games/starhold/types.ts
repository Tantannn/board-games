import type { RoleId, SectorId } from './constants';
import type { DraftStep } from './draft/draftLogic';
import type { TimerSettings } from './timer/timerLogic';

export interface PlayerState {
  credits: number;
  station: SectorId[];
  /** Cards tucked under Xeno-Vault: only the count matters. */
  tucked: number;
  /** Holo-Designer upgrades, one entry per gold token: +1 point each while the sector stays in the station. */
  marks: SectorId[];
  /** Round in which Anomaly Zone was built (it is not wild if built in the final round). */
  anomalyRound: number | null;
}

export type OncePerTurn = 'income' | 'ability' | 'matterConverter' | 'xenoVault' | 'nanoFabricator';

export interface TurnState {
  gathered: boolean;
  /** Holder of a hijacked role: may gather, nothing else. */
  gatherOnly: boolean;
  /** Scanned cards waiting for the player to keep one. */
  pending: SectorId[];
  built: number;
  buildLimit: number;
  used: OncePerTurn[];
  /** Credits spent building this turn (Nano-Recycler refunds them). */
  spent: number;
  /** Corporate Spy: whose hand is being looked at, and the card taken (may be built as a bonus). */
  spyTarget: string | null;
  spyCard: SectorId | null;
  spyBuilt: boolean;
}

export type Stage =
  | { kind: 'draft'; steps: DraftStep[]; step: number; pool: RoleId[]; poolSize: number; up: RoleId[]; down: RoleId | null }
  | { kind: 'theater'; queue: string[] }
  | { kind: 'turn'; call: RoleId; actor: string; turn: TurnState }
  | { kind: 'over' };

export interface Hack { role: RoleId; by: string }

/** `used`: once-per-turn sector effects the hijacker already spent before the pause. */
export interface Hijack extends Hack { used: OncePerTurn[] }

/** Galactic CEO: `payer` got the chip and owes `to` 1 Credit or 1 card. */
export interface Tribute { payer: string; to: string }

// Server stores events, not text.
export type LogEvent =
  | { kind: 'draft'; round: number; up: RoleId[] }
  | { kind: 'called'; role: RoleId; player: string }
  | { kind: 'eliminated'; role: RoleId; by: string }
  | { kind: 'skipped'; role: RoleId }
  | { kind: 'hacked'; from: string; to: string; credits: number }
  | { kind: 'hackSet'; player: string }
  | { kind: 'hijackSet'; player: string }
  | { kind: 'hijacked'; role: RoleId; by: string; holder: string }
  | { kind: 'tariff'; player: string; from: string }
  | { kind: 'spied'; player: string; target: string }
  | { kind: 'chipGiven'; from: string; to: string }
  | { kind: 'tributePaid'; from: string; to: string; what: 'credit' | 'card' }
  | { kind: 'taxed'; from: string; to: string }
  | { kind: 'refund'; player: string; credits: number }
  | { kind: 'scouted'; player: string; how: 'credits' | 'cards' }
  | { kind: 'exchanged'; player: string; target: string; mine: SectorId; theirs: SectorId; paid: number }
  | { kind: 'upgraded'; player: string; count: number }
  | { kind: 'consul'; player: string; credits: number }
  | { kind: 'gather'; player: string; how: 'credits' | 'cards' }
  | { kind: 'income'; player: string; credits: number }
  | { kind: 'built'; player: string; sector: SectorId }
  | { kind: 'destroyed'; by: string; target: string; sector: SectorId; via: 'warmonger' | 'cannon' }
  | { kind: 'swapped'; player: string; target: string }
  | { kind: 'redrew'; player: string; count: number }
  | { kind: 'theater'; player: string; target: string }
  | { kind: 'chip'; player: string }
  | { kind: 'complete'; player: string }
  | { kind: 'left'; player: string };

export interface StarholdState {
  round: number;
  /** Sectors needed to finish a station this game. */
  goal: number;
  stage: Stage;
  players: Record<string, PlayerState>;
  hands: Record<string, SectorId[]>;
  deck: SectorId[];
  picks: Record<string, RoleId[]>;
  chip: string;
  /** Role -> holder, filled as roles are called this round. */
  reveals: Partial<Record<RoleId, string>>;
  eliminated: RoleId | null;
  hacked: Hack | null;
  hijack: Hijack | null;
  tribute: Tribute | null;
  /** Roles in play this game, in call order. */
  roleDeck: RoleId[];
  /** Commander was eliminated: holder still takes the chip at round end. Secret until then. */
  chipClaim: string | null;
  /** Players with a finished station, in completion order. Non-empty = final round. */
  completed: string[];
  log: LogEvent[];
  left: string[];
  timer: TimerSettings;
  /** Server epoch ms when the current step's clock hits 0; null when the timer is off or the game is over. */
  phaseEndsAt: number | null;
  /** The deadline is re-armed once, when the table first opens: the room may have waited for players. */
  clockStarted: boolean;
  /** Identifies the current step so the clock re-arms only when the step changes. */
  clockKey: string;
}

/** What a client sees: secrets stripped by `toView`. */
export interface StarholdView extends Omit<StarholdState, 'deck' | 'hands' | 'picks' | 'hacked' | 'hijack' | 'chipClaim'> {
  deckSize: number;
  handSizes: Record<string, number>;
  /** Only the viewer's own hand. */
  hand: SectorId[];
  /** Only the viewer's own roles. */
  myRoles: RoleId[];
  /** Only set for the Hacker who chose it. */
  myHack: RoleId | null;
  myHijack: RoleId | null;
  /** Corporate Spy only: the hand being looked at. */
  peek: SectorId[];
}

export type BuildPayment =
  | { kind: 'pay'; cards: number[] }
  | { kind: 'scaffold' }
  | { kind: 'sacrifice'; sector: number };

// Client-side signatures of the moves in game.ts.
export interface StarholdMoves {
  pickRole: (role: RoleId) => void;
  burnRole: (role: RoleId) => void;
  theaterSwap: (target: string | null, mine: RoleId | null, slot: number) => void;
  gather: (how: 'credits' | 'cards') => void;
  keepCard: (index: number) => void;
  collectIncome: () => void;
  build: (card: number, payment: BuildPayment) => void;
  eliminate: (role: RoleId) => void;
  hack: (role: RoleId) => void;
  brokerSwap: (target: string) => void;
  brokerRedraw: (cards: number[]) => void;
  destroy: (target: string, sector: number) => void;
  fireCannon: (target: string, sector: number) => void;
  matterConvert: (card: number) => void;
  tuck: (card: number) => void;
  fabricate: () => void;
  endTurn: () => void;
  timeUp: () => void;
  startClock: () => void;
  hijack: (role: RoleId) => void;
  spyLook: (target: string) => void;
  spyTake: (index: number) => void;
  assignChip: (target: string) => void;
  payTribute: (what: 'credit' | 'card', card: number) => void;
  overseerTax: () => void;
  scout: (how: 'credits' | 'cards') => void;
  exchange: (mine: number, target: string, theirs: number) => void;
  holoUpgrade: (sectors: number[]) => void;
  quit: () => void;
}
