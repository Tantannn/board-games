import type { ActionId, Role } from './constants';

export interface Card { role: Role; revealed: boolean }
export interface Noble { coins: number; cards: Card[] }

/** What happens once a pending Influence loss has been paid. */
export type Then =
  | { readonly k: 'turnEnd'; readonly actor: string }
  /** Action survived a challenge: go on to the block window. */
  | { readonly k: 'proceed'; readonly actor: string; readonly action: ActionId; readonly target: string | null }
  /** Action goes through (nobody blocked, or the block was a bluff). */
  | { readonly k: 'resolve'; readonly actor: string; readonly action: ActionId; readonly target: string | null };

export type Stage =
  | { kind: 'declare'; actor: string }
  | { kind: 'challengeAction'; actor: string; action: ActionId; target: string | null; pending: string[] }
  | { kind: 'block'; actor: string; action: ActionId; target: string | null; pending: string[] }
  | {
    kind: 'challengeBlock'; actor: string; action: ActionId; target: string | null;
    blocker: string; claim: Role; pending: string[];
  }
  | { kind: 'lose'; who: string; then: Then }
  | { kind: 'exchange'; actor: string; drawn: Role[] }
  | { kind: 'over' };

export type LogEvent =
  | { kind: 'turn'; player: string }
  | { kind: 'act'; player: string; action: ActionId; target: string | null }
  | { kind: 'challenge'; challenger: string; claimant: string; role: Role }
  | { kind: 'proved'; player: string; role: Role }
  | { kind: 'bluff'; player: string; role: Role }
  | { kind: 'block'; player: string; role: Role }
  | { kind: 'blockStands'; player: string }
  | { kind: 'lose'; player: string; role: Role }
  | { kind: 'exile'; player: string }
  | { kind: 'gain'; player: string; n: number }
  | { kind: 'plunder'; player: string; target: string; n: number }
  | { kind: 'refund'; player: string; n: number }
  | { kind: 'exchange'; player: string }
  | { kind: 'fizzle'; action: ActionId }
  | { kind: 'win'; player: string };

export interface CrownState {
  order: string[];
  nobles: Record<string, Noble>;
  deck: Role[];
  treasury: number;
  stage: Stage;
  log: LogEvent[];
}

export interface PublicCard { role: Role | null; revealed: boolean }

/** Other nobles' face-down cards and the deck are hidden. */
export type CrownView = Omit<CrownState, 'deck' | 'nobles' | 'stage'> & {
  deckSize: number;
  nobles: Record<string, { coins: number; cards: PublicCard[] }>;
  stage: Stage;
};

export interface CrownMoves {
  declare: (action: ActionId, target?: string) => void;
  challenge: () => void;
  pass: () => void;
  block: (role: Role) => void;
  lose: (cardIndex: number) => void;
  exchange: (keep: number[]) => void;
}

export interface CrownResult { winners: string[]; scores: Record<string, number> }
