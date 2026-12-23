export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 5;

export const START_CASH = 30;
export const START_SHARES = 2;
export const SHARE_COPIES = 5;
export const agentsFor = (players: number): number => (players === 3 ? 4 : 3);

/** Sky-Exchange values; a cargo marker is an index into this list. */
export const TRACK = [0, 5, 10, 20, 30] as const;
export const MIN_SHARE_PRICE = 5;
export const MORTGAGE_LOAN = 12;
export const MORTGAGE_REDEEM = 15;

export const CARGO_IDS = ['brass', 'amber', 'silk', 'aether'] as const;
export type CargoId = (typeof CARGO_IDS)[number];

export const CARGOS = {
  brass: { costs: [1, 2, 3], payout: 18 },
  amber: { costs: [2, 3, 4], payout: 24 },
  silk: { costs: [3, 4, 5], payout: 30 },
  aether: { costs: [3, 4, 5, 5], payout: 36 },
} as const satisfies Record<CargoId, { costs: readonly number[]; payout: number }>;

export const SHIPS = 3;
export const MAX_START = 5;
export const START_SUM = 9;
/** Cloudgate. Moving strictly past it docks the airship. */
export const GATE = 13;

export const DOCK_IDS = ['dockA', 'dockB', 'dockC'] as const;
export const HANGAR_IDS = ['hangarA', 'hangarB', 'hangarC'] as const;
export const SPOT_IDS = [
  ...DOCK_IDS, ...HANGAR_IDS, 'underwriter', 'navJunior', 'navChief', 'captain', 'mate',
] as const;
export type SpotId = (typeof SPOT_IDS)[number];

export const SPOT_COST: Record<SpotId, number> = {
  dockA: 4, dockB: 3, dockC: 2, hangarA: 4, hangarB: 3, hangarC: 2,
  underwriter: 0, navJunior: 2, navChief: 5, captain: 5, mate: 5,
};

/** Payout of berth A, B, C (same for docks and hangars). */
export const BERTH_PAY = [6, 8, 15] as const;
export const UNDERWRITER_BONUS = 10;
/** Total claims owed for 0..3 crashed airships. */
export const CLAIMS = [0, 6, 14, 29] as const;

export type Step = 'place' | 'roll' | 'board' | 'navigate' | 'plunder' | 'settle';

const TAIL = ['roll', 'place', 'roll', 'board', 'place', 'navigate', 'roll', 'plunder', 'settle'] as const;
export const scriptFor = (players: number): readonly Step[] =>
  players === 3 ? ['place', 'place', ...TAIL] : ['place', ...TAIL];
