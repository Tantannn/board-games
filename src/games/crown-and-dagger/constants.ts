export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 6;

export const ROLES = ['duke', 'assassin', 'knight', 'envoy', 'queen'] as const;
export type Role = (typeof ROLES)[number];
export const COPIES_PER_ROLE = 3;

export const TREASURY_TOTAL = 50;
export const START_COINS = 2;
/** Optional balance rule from the rules sheet, applied automatically at 2 players. */
export const START_COINS_DUEL = 1;
export const USURP_COST = 7;
export const FORCED_USURP_AT = 10;
export const ASSASSINATE_COST = 3;
export const CARDS_PER_PLAYER = 2;

export const ACTION_IDS = ['stipend', 'tribute', 'usurp', 'tax', 'assassinate', 'plunder', 'exchange'] as const;
export type ActionId = (typeof ACTION_IDS)[number];

export type BlockScope = 'anyone' | 'target';

export interface ActionDef {
  /** Role a player must claim (and can be challenged on); null for General Actions. */
  readonly claim: Role | null;
  readonly cost: number;
  readonly needsTarget: boolean;
  readonly blockedBy: readonly Role[];
  readonly blockScope: BlockScope;
}

export const ACTIONS = {
  stipend: { claim: null, cost: 0, needsTarget: false, blockedBy: [], blockScope: 'target' },
  tribute: { claim: null, cost: 0, needsTarget: false, blockedBy: ['duke'], blockScope: 'anyone' },
  usurp: { claim: null, cost: USURP_COST, needsTarget: true, blockedBy: [], blockScope: 'target' },
  tax: { claim: 'duke', cost: 0, needsTarget: false, blockedBy: [], blockScope: 'target' },
  assassinate: { claim: 'assassin', cost: ASSASSINATE_COST, needsTarget: true, blockedBy: ['queen'], blockScope: 'target' },
  plunder: { claim: 'knight', cost: 0, needsTarget: true, blockedBy: ['knight', 'envoy'], blockScope: 'target' },
  exchange: { claim: 'envoy', cost: 0, needsTarget: false, blockedBy: [], blockScope: 'target' },
} as const satisfies Record<ActionId, ActionDef>;

export const ROLE_GLYPH = { duke: '👑', assassin: '🗡️', knight: '⚔️', envoy: '📜', queen: '🏆' } as const satisfies Record<Role, string>;
