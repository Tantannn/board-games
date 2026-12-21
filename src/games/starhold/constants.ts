export const SECTOR_TYPES = ['command', 'science', 'industrial', 'tactical', 'experimental'] as const;
export type SectorType = (typeof SECTOR_TYPES)[number];

// Core roles are ids 1-8. Expansion roles are 11-18 (same slot as core id - 10) plus two slot-9 roles.
// A game uses ONE role per slot; slots are called in ascending order.
export const ROLES = [
  { id: 1, slot: 1, set: 'core' }, { id: 2, slot: 2, set: 'core' }, { id: 3, slot: 3, set: 'core' },
  { id: 4, slot: 4, set: 'core' }, { id: 5, slot: 5, set: 'core' }, { id: 6, slot: 6, set: 'core' },
  { id: 7, slot: 7, set: 'core' }, { id: 8, slot: 8, set: 'core' },
  { id: 11, slot: 1, set: 'expansion' }, { id: 12, slot: 2, set: 'expansion' }, { id: 13, slot: 3, set: 'expansion' },
  { id: 14, slot: 4, set: 'expansion' }, { id: 15, slot: 5, set: 'expansion' }, { id: 16, slot: 6, set: 'expansion' },
  { id: 17, slot: 7, set: 'expansion' }, { id: 18, slot: 8, set: 'expansion' },
  { id: 19, slot: 9, set: 'expansion' }, { id: 20, slot: 9, set: 'expansion' },
] as const;

export type RoleId = (typeof ROLES)[number]['id'];
export const ROLE_IDS: readonly RoleId[] = ROLES.map((r) => r.id);

export const slotOf = (id: RoleId): number => ROLES.find((r) => r.id === id)?.slot ?? 0;
/** Call order: by slot, then id. */
export const byCallOrder = (a: RoleId, b: RoleId): number => slotOf(a) - slotOf(b) || a - b;

// Role numbers named once so rules never use magic numbers.
export const ROLE = {
  eliminator: 1, hacker: 2, dataBroker: 3, commander: 4,
  aegisTech: 5, voidTrader: 6, chiefEngineer: 7, warmonger: 8,
  neuralHijacker: 11, tariffDroid: 12, corporateSpy: 13, galacticCeo: 14,
  aiOverseer: 15, nanoRecycler: 16, starScout: 17, envoy: 18, holoDesigner: 19, consul: 20,
} as const satisfies Record<string, RoleId>;

/** Roles that collect Credits per Sector of one type. */
export const INCOME_TYPE = {
  [ROLE.commander]: 'command',
  [ROLE.aegisTech]: 'science',
  [ROLE.voidTrader]: 'industrial',
  [ROLE.warmonger]: 'tactical',
  [ROLE.galacticCeo]: 'command',
  [ROLE.aiOverseer]: 'science',
  [ROLE.envoy]: 'tactical',
} as const satisfies Partial<Record<RoleId, SectorType>>;

/** Holders of these can never be discarded face up (they pass the Command Chip). */
export const CHIP_ROLES: readonly RoleId[] = [ROLE.commander, ROLE.galacticCeo];
/** Roles that hit other players' sectors (Bunker Vault and Deflector Grid answer to them). */
export const RANK_EIGHT: readonly RoleId[] = [ROLE.warmonger, ROLE.envoy];

export const STAR_SCOUT_GAIN = 4;
export const CONSUL_BONUS = 3;
export const TARIFF_GAIN = 1;
export const TRIBUTE_AMOUNT = 1;
export const HOLO_MAX_MARKS = 2;

export const START_CREDITS = 2;
export const START_HAND = 4;
/** Sectors needed to finish a station: 7, or 8 with 2-3 players. */
export const STATION_GOAL = 7;
export const STATION_GOAL_SMALL_TABLE = 8;
export const stationGoal = (players: number): number =>
  players <= TWO_ROLE_MAX_PLAYERS ? STATION_GOAL_SMALL_TABLE : STATION_GOAL;
export const CONSUL_MIN_PLAYERS = 5;
export const NINE_ROLE_PLAYERS: readonly number[] = [3, 8];
export const GATHER_CREDITS = 2;
export const GATHER_SCAN = 2;
export const SCANNER_SCAN = 3;
export const ENGINEER_EXTRA_CARDS = 2;
export const ENGINEER_BUILD_LIMIT = 3;
export const BASE_BUILD_LIMIT = 1;
export const VOID_TRADER_BONUS = 1;
export const MINE_BONUS = 1;
export const FABRICATOR_COST = 2;
export const FABRICATOR_CARDS = 3;
export const CONVERTER_GAIN = 2;
export const BAILOUT_GAIN = 1;
export const HYDROPONICS_CARDS = 2;
export const MEGASTRUCTURE_LIMIT = 5;
export const PURPLE_IN_DECK = 14;
/** Seats at or below this pick two roles each. */
export const TWO_ROLE_MAX_PLAYERS = 3;

export const BONUS = {
  spectrum: 3, firstOnline: 4, laterOnline: 2,
  stargate: 2, assemblyNexus: 3, titaniumMonolith: 5, holoMonument: 5, encryptedCache: 3,
} as const;

interface SectorDef { readonly id: string; readonly type: SectorType; readonly cost: number; readonly copies: number }

// Basic sectors: 54 cards. Experimental: 30 sectors, one copy each, 14 shuffled into the deck.
export const SECTORS = [
  { id: 'sensorArray', type: 'tactical', cost: 1, copies: 3 },
  { id: 'detentionBrig', type: 'tactical', cost: 2, copies: 3 },
  { id: 'dropZone', type: 'tactical', cost: 3, copies: 3 },
  { id: 'defenseBastion', type: 'tactical', cost: 5, copies: 2 },
  { id: 'officerQuarters', type: 'command', cost: 3, copies: 5 },
  { id: 'commandDeck', type: 'command', cost: 4, copies: 4 },
  { id: 'coreSpire', type: 'command', cost: 5, copies: 3 },
  { id: 'relayNode', type: 'science', cost: 1, copies: 3 },
  { id: 'bioLab', type: 'science', cost: 2, copies: 3 },
  { id: 'researchArray', type: 'science', cost: 3, copies: 3 },
  { id: 'quantumCore', type: 'science', cost: 5, copies: 2 },
  { id: 'cantina', type: 'industrial', cost: 1, copies: 5 },
  { id: 'exchangeHub', type: 'industrial', cost: 2, copies: 4 },
  { id: 'cargoBay', type: 'industrial', cost: 2, copies: 3 },
  { id: 'dockingRing', type: 'industrial', cost: 3, copies: 3 },
  { id: 'starport', type: 'industrial', cost: 4, copies: 3 },
  { id: 'tradeSpire', type: 'industrial', cost: 5, copies: 2 },
  { id: 'orbitalCannon', type: 'experimental', cost: 3, copies: 1 },
  { id: 'harmonicSpire', type: 'experimental', cost: 4, copies: 1 },
  { id: 'assemblyNexus', type: 'experimental', cost: 5, copies: 1 },
  { id: 'stargate', type: 'experimental', cost: 6, copies: 1 },
  { id: 'autoFoundry', type: 'experimental', cost: 5, copies: 1 },
  { id: 'naniteScaffold', type: 'experimental', cost: 3, copies: 1 },
  { id: 'asteroidMine', type: 'experimental', cost: 6, copies: 1 },
  { id: 'deflectorGrid', type: 'experimental', cost: 6, copies: 1 },
  { id: 'anomalyZone', type: 'experimental', cost: 2, copies: 1 },
  { id: 'creditVault', type: 'experimental', cost: 5, copies: 1 },
  { id: 'titaniumMonolith', type: 'experimental', cost: 5, copies: 1 },
  { id: 'bunkerVault', type: 'experimental', cost: 3, copies: 1 },
  { id: 'matterConverter', type: 'experimental', cost: 5, copies: 1 },
  { id: 'dataArchive', type: 'experimental', cost: 6, copies: 1 },
  { id: 'starChartChamber', type: 'experimental', cost: 5, copies: 1 },
  { id: 'megastructure', type: 'experimental', cost: 4, copies: 1 },
  { id: 'xenoVault', type: 'experimental', cost: 4, copies: 1 },
  { id: 'cryoCrypt', type: 'experimental', cost: 5, copies: 1 },
  { id: 'deepSpaceScanner', type: 'experimental', cost: 4, copies: 1 },
  { id: 'hydroponicsBay', type: 'experimental', cost: 6, copies: 1 },
  { id: 'bailoutProtocol', type: 'experimental', cost: 4, copies: 1 },
  { id: 'megaprinter', type: 'experimental', cost: 5, copies: 1 },
  { id: 'omniRelay', type: 'experimental', cost: 6, copies: 1 },
  { id: 'encryptedCache', type: 'experimental', cost: 0, copies: 1 },
  { id: 'nanoFabricator', type: 'experimental', cost: 5, copies: 1 },
  { id: 'shuttleBay', type: 'experimental', cost: 2, copies: 1 },
  { id: 'holoMonument', type: 'experimental', cost: 3, copies: 1 },
  { id: 'simChamber', type: 'experimental', cost: 6, copies: 1 },
  { id: 'smugglersCove', type: 'experimental', cost: 6, copies: 1 },
  { id: 'singularityCore', type: 'experimental', cost: 5, copies: 1 },
] as const satisfies readonly SectorDef[];

export type SectorId = (typeof SECTORS)[number]['id'];

export const SECTOR_BY_ID: Readonly<Record<SectorId, SectorDef>> = Object.fromEntries(
  SECTORS.map((s) => [s.id, s]),
) as Record<SectorId, SectorDef>;
