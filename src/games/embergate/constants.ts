export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 4;

export const SUITS = ['steward', 'warfare', 'forge', 'voyage'] as const;
export type Suit = (typeof SUITS)[number];

export const ACTIONS = ['tax', 'build', 'repair', 'move', 'battle', 'influence', 'secure'] as const;
export type ActionKind = (typeof ACTIONS)[number];

export const SUIT_ACTIONS = {
  steward: ['tax', 'repair', 'influence'],
  warfare: ['battle', 'move', 'secure'],
  forge: ['build', 'repair'],
  voyage: ['move', 'influence'],
} as const satisfies Record<Suit, readonly ActionKind[]>;

/** Pips by rank 1..7. */
export const PIPS = {
  steward: [4, 4, 3, 3, 3, 2, 1],
  warfare: [3, 3, 2, 2, 2, 2, 1],
  forge: [4, 4, 3, 3, 2, 2, 1],
  voyage: [4, 4, 3, 3, 2, 2, 1],
} as const satisfies Record<Suit, readonly number[]>;

export const RES = ['alloy', 'ember', 'arms', 'relic', 'mind'] as const;
export type Res = (typeof RES)[number];

/** What a resource buys in the Prelude. 'copy' = any action of the lead suit; arms buys none, see the `arm` move. */
export const PRELUDE = {
  alloy: ['build', 'repair'],
  ember: ['move'],
  arms: [],
  relic: ['secure'],
  mind: 'copy',
} as const satisfies Record<Res, readonly ActionKind[] | 'copy'>;

export const AMBS = ['magnate', 'jailer', 'conqueror', 'curator', 'seer'] as const;
export type AmbId = (typeof AMBS)[number];
export const AMB_RANK = { magnate: 2, jailer: 3, conqueror: 4, curator: 5, seer: 6 } as const satisfies Record<AmbId, number>;

/** The 3 double-sided markers: [first, second] power. `flipAfter` = the chapter whose end flips it to gold. */
export const AMB_MARKERS = [
  { blue: [2, 0], gold: [4, 2], flipAfter: 1 },
  { blue: [3, 2], gold: [6, 3], flipAfter: 2 },
  { blue: [5, 3], gold: [9, 4], flipAfter: 3 },
] as const;
/** The ambitions a card can declare: "7" any, "1" none, "2".."6" the matching one. */
export const ambitionsOf = (rank: number): readonly AmbId[] => {
  if (rank === 7) return AMBS;
  return AMBS.filter((a) => rank > 1 && AMB_RANK[a] === rank);
};
export const MAX_CHAPTER = 5;
export const MAX_MARKERS = 3;
export const WIN_POWER = { 2: 33, 3: 30, 4: 27 } as const;
export const HAND = 6;

export const SUPPLY = { ships: 15, cities: 5, ports: 5, agents: 10 } as const;
export const RES_SUPPLY = 5;
export const BASE_CAP = 2;
export const MAX_CAP = 6;
/** Bonus uncovered by the 1st..5th city built; added to an untied first place. */
export const CITY_BONUS = [0, 0, 0, 2, 3] as const;
/** Start: ships and a building in A (city) and B (starport); ships only in each C system. */
export const START_SHIPS = { a: 3, b: 3, c: 2 } as const;
/** Raid cost in keys of each resource slot. Slots 1-2 are always open; the rest open as cities are built. Slot 7 is Ancient Holdings'. */
export const SLOT_KEYS = [3, 3, 2, 1, 1, 1, 4] as const;
export const BASE_SLOTS = 2;
export const BOARD_SLOTS = 6;
export const ANCIENT_SLOT = 6;

export const COURT_SIZE = { 2: 3, 3: 4, 4: 4 } as const;

// ---- Battle dice -------------------------------------------------------
export interface Face { readonly ship: number; readonly bld: number; readonly self: number; readonly icpt: number; readonly keys: number }
const face = (f: Partial<Face>): Face => ({ ship: 0, bld: 0, self: 0, icpt: 0, keys: 0, ...f });
export const DICE = {
  skirmish: [face({}), face({ ship: 1 }), face({ ship: 1 }), face({ ship: 1 }), face({ ship: 1 }), face({ ship: 2 })],
  assault: [face({ ship: 2 }), face({ ship: 2 }), face({ ship: 1, bld: 1 }), face({ ship: 2, bld: 1, self: 1 }), face({ self: 1 }), face({ icpt: 1 })],
  raid: [face({ keys: 1 }), face({ keys: 1 }), face({ keys: 2 }), face({ bld: 1 }), face({ self: 1 }), face({ icpt: 1 })],
} as const satisfies Record<string, readonly Face[]>;
export type DieKind = keyof typeof DICE;
export const DIE_KINDS = ['skirmish', 'assault', 'raid'] as const satisfies readonly DieKind[];
export const DICE_PER_KIND = 6;
/** Raid cost in keys of each Guild card (printed on the card). */
export const GUILD_RAID: Readonly<Record<string, number>> = {
  BC01: 3, BC02: 2, BC03: 2, BC04: 2, BC05: 2, BC06: 2, BC07: 3, BC08: 2, BC09: 2, BC10: 2, BC11: 2, BC12: 2, BC13: 2,
  BC14: 2, BC15: 3, BC16: 2, BC17: 2, BC18: 2, BC19: 3, BC20: 2, BC21: 3, BC22: 1, BC23: 2, BC24: 2, BC25: 1,
};

// ---- Court cards -------------------------------------------------------
const range = (from: number, to: number): string[] =>
  Array.from({ length: to - from + 1 }, (_, i) => `BC${String(from + i).padStart(2, '0')}`);
export const GUILD_IDS = range(1, 25);
export const VOX_IDS = range(26, 31);
export const GUILD_RES: Readonly<Record<string, Res>> = Object.fromEntries(
  GUILD_IDS.map((id, i) => [id, RES[[0, 1, 2, 4, 3][Math.floor(i / 5)] ?? 0] as Res]),
);
/** Loyal guilds survive unrest and let any token pay for their resource. */
export const LOYAL: Readonly<Record<string, Res>> = { BC01: 'alloy', BC07: 'ember', BC15: 'arms', BC19: 'mind', BC21: 'relic' };
/** The suit each Union card is placed beside. */
export const UNION_SUIT = { BC04: 'steward', BC05: 'forge', BC10: 'voyage', BC11: 'warfare' } as const satisfies Record<string, Suit>;

/** Abilities from cards and lore. `perk` = the card that grants it; `kind` = the action (and pip) it costs; none = a Prelude. */
export interface AbilityDef { readonly perk: string; readonly kind?: ActionKind; readonly once?: boolean }
export const ABILITIES = {
  BC02: { perk: 'BC02' }, BC03: { perk: 'BC03' }, BC04: { perk: 'BC04' }, BC05: { perk: 'BC05' }, BC06: { perk: 'BC06' },
  BC08: { perk: 'BC08' }, BC09: { perk: 'BC09' }, BC10: { perk: 'BC10' }, BC11: { perk: 'BC11' }, BC12: { perk: 'BC12' },
  BC13: { perk: 'BC13' }, BC14: { perk: 'BC14' }, BC15: { perk: 'BC15' }, BC16: { perk: 'BC16' }, BC17: { perk: 'BC17' },
  BC20: { perk: 'BC20' }, BC23: { perk: 'BC23' }, BC24: { perk: 'BC24', once: true },
  farswap: { perk: 'BC17' },
  manufacture: { perk: 'BC02', kind: 'build' }, synthesize: { perk: 'BC09', kind: 'build' }, pressgang: { perk: 'BC12', kind: 'build' },
  execute: { perk: 'BC12', kind: 'influence' }, abduct: { perk: 'BC14', kind: 'battle' }, trade: { perk: 'BC23', kind: 'tax' },
  summon: { perk: 'summon', kind: 'build', once: true }, rifles: { perk: 'rifles', kind: 'battle' },
  nurture: { perk: 'living', kind: 'build' }, prune: { perk: 'living', kind: 'repair' },
} as const satisfies Record<string, AbilityDef>;
export type AbilityId = keyof typeof ABILITIES;
export const isGuild = (id: string): boolean => GUILD_IDS.includes(id);

// ---- Leaders and lore --------------------------------------------------
export const LEADERS = {
  patriarch: ['beloved', 'just'],
  oracle: ['mysticTax', 'cryptic'],
  drinker: ['drinkerTax', 'drinkerTycoon'],
  parvenu: ['ambitious', 'callow'],
  insurgent: ['committed', 'moveTwo'],
  champion: ['warMove', 'violent'],
  banquet: ['charisma', 'generous'],
  tribune: ['bold', 'paranoid'],
} as const;
export type LeaderId = keyof typeof LEADERS;
export const LEADER_IDS = Object.keys(LEADERS) as LeaderId[];

export const LORE_IDS = [
  'summon', 'rifles', 'sprinter', 'mirror', 'harbors', 'signal', 'drones',
  'gatePorts', 'cloudCities', 'living', 'gateStations', 'railgun', 'ancient', 'torpedoes',
] as const;
export type LoreId = (typeof LORE_IDS)[number];
