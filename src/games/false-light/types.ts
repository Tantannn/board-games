import type { Role, WakeRole } from './constants';

/** What a player learned or did at night. Private to that player until the end. */
export type Note =
  | { kind: 'copied'; player: string; role: Role }
  /** Fellow wreckers; an empty list means you are the only one. */
  | { kind: 'pack'; players: string[] }
  | { kind: 'wreckers'; players: string[] }
  | { kind: 'ringers'; players: string[] }
  | { kind: 'sawPlayer'; player: string; role: Role }
  | { kind: 'sawTide'; slot: number; role: Role }
  | { kind: 'stole'; player: string; role: Role }
  | { kind: 'swapped'; a: string; b: string }
  | { kind: 'drifted'; slot: number }
  | { kind: 'ownCard'; role: Role };

/** The choice a player can make in the current night step. */
export type Power = 'copy' | 'lonePeek' | 'look' | 'steal' | 'fog' | 'drift';

export type NightAction =
  | { kind: 'copy' | 'lookPlayer' | 'steal'; player: string }
  | { kind: 'lookTide'; slots: number[] }
  | { kind: 'fog'; a: string; b: string }
  | { kind: 'drift'; slot: number };

export type Team = 'village' | 'wreckers' | 'captain';

export interface Outcome {
  /** Voted out, before the Harpooner's shot. */
  voted: string[];
  /** Everyone who drowned, including harpooned players. */
  drowned: string[];
  teams: Team[];
  winners: string[];
}

export type Stage =
  /** The clock starts with the first ready player; null until then. */
  | { kind: 'peek'; ready: string[]; endsAt: number | null }
  | { kind: 'night'; steps: WakeRole[]; step: number; endsAt: number; done: string[] }
  | { kind: 'day'; endsAt: number; ready: string[] }
  | { kind: 'vote'; endsAt: number; votes: Record<string, string> }
  | { kind: 'over'; votes: Record<string, string>; outcome: Outcome };

export type LogEvent =
  | { kind: 'dusk' }
  | { kind: 'wake'; role: WakeRole }
  | { kind: 'dawn' }
  | { kind: 'voteOpen' }
  | { kind: 'voted'; player: string; target: string }
  | { kind: 'drowned'; player: string }
  | { kind: 'harpooned'; player: string; by: string }
  | { kind: 'nobody' }
  | { kind: 'teamWins'; team: Team }
  | { kind: 'noWinner' };

export interface LightState {
  order: string[];
  /** Every card in play, sorted: public knowledge. */
  deck: Role[];
  /** The card each player was dealt; it alone decides when they wake. */
  dealt: Record<string, Role>;
  /** The card now in front of each player; it decides their team at the end. */
  cards: Record<string, Role>;
  tide: Role[];
  /** The role the Echo card stands for, once its owner has copied someone. */
  echoRole: Role | null;
  notes: Record<string, Note[]>;
  dayMinutes: number;
  stage: Stage;
  log: LogEvent[];
}

export type PublicStage =
  | Extract<Stage, { kind: 'peek' | 'day' | 'over' }>
  | (Omit<Extract<Stage, { kind: 'night' }>, 'done'> & { power: Power | null })
  | { kind: 'vote'; endsAt: number; voted: string[]; myVote: string | null };

export interface FinalReveal {
  dealt: Record<string, Role>;
  cards: Record<string, Role>;
  tide: Role[];
  echoRole: Role | null;
  notes: Record<string, Note[]>;
}

/** What one seat may know: own dealt card and own notes; everything else only once the game is over. */
export interface LightView {
  order: string[];
  deck: Role[];
  dayMinutes: number;
  log: LogEvent[];
  stage: PublicStage;
  myDealt: Role | null;
  myNotes: Note[];
  reveal: FinalReveal | null;
}

export interface LightMoves {
  setReady: (ready: boolean) => void;
  act: (action: NightAction) => void;
  vote: (target: string) => void;
  timeUp: () => void;
}

export interface LightResult { winners: string[] }
