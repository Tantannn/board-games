// Tweak freely: all balance numbers for Night Market (the Lantern Row rules) live here.
// Glossary: in code a "stall" is a numbered PLOT on the map; a "vendor" is a STALL TILE from the bag.
export const NIGHTS = 6;
export const START_COINS = 50;
/** Coin notes come in 10s: every payment is a multiple of this. */
export const COIN_STEP = 10;
export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 5;
/** Every stall type has this many more tiles in the bag than its max chain size. */
export const SPARE_TILES = 3;

interface StallDef {
  readonly id: string;
  readonly max: number;
  readonly group: string;
  readonly icon: string;
  readonly blurb: string;
}

export const STALL_DEFS = [
  { id: 'boba', max: 3, group: 'Drinks & Sweets', icon: '🧋', blurb: 'Hand-shaken milk tea and warm tapioca pearls' },
  { id: 'sugarArt', max: 3, group: 'Drinks & Sweets', icon: '🍭', blurb: 'Molten caramel spun into glowing zodiac figures' },
  { id: 'fortune', max: 3, group: 'Games & Crafts', icon: '🔮', blurb: 'Bamboo fortune sticks and handwritten charms' },
  { id: 'satay', max: 4, group: 'Street Bites', icon: '🍢', blurb: 'Smoky spiced skewers sizzling over open embers' },
  { id: 'lanterns', max: 4, group: 'Games & Crafts', icon: '🏮', blurb: 'Painted silk and bamboo lanterns lit from within' },
  { id: 'ringToss', max: 4, group: 'Games & Crafts', icon: '🎯', blurb: 'Classic carnival booth lined with porcelain prizes' },
  { id: 'guaBao', max: 5, group: 'Hearty Fare', icon: '🥟', blurb: 'Pillowy steamed buns stuffed with braised pork and peanut' },
  { id: 'woven', max: 5, group: 'Market Wares', icon: '🧺', blurb: 'Embroidered scarves, fans, and dyed night fabrics' },
  { id: 'scallionPancake', max: 5, group: 'Street Bites', icon: '🥞', blurb: 'Flaky griddled pancakes layered with scallion and egg' },
  { id: 'noodles', max: 6, group: 'Hearty Fare', icon: '🍜', blurb: 'Hand-pulled noodles tossed in rich midnight broth' },
  { id: 'oysterOmelet', max: 6, group: 'Hearty Fare', icon: '🦪', blurb: 'Fresh oysters folded into a sizzling egg and starch omelet' },
  { id: 'stinkyTofu', max: 6, group: 'Street Bites', icon: '🍲', blurb: 'Crisp fermented tofu with pickled cabbage and chili sauce' },
] as const satisfies readonly StallDef[];

export type VendorType = (typeof STALL_DEFS)[number]['id'];

export const VENDOR_TYPES = STALL_DEFS.map((d) => d.id) as readonly VendorType[];

const byId = <T,>(pick: (d: (typeof STALL_DEFS)[number]) => T): Record<VendorType, T> =>
  Object.fromEntries(STALL_DEFS.map((d) => [d.id, pick(d)])) as Record<VendorType, T>;

/** Max chain size of each stall type. */
export const VENDOR_TARGET = byId((d) => d.max);
export const VENDOR_ICON = byId((d) => d.icon);
export const VENDOR_GROUP = byId((d) => d.group);
export const VENDOR_BLURB = byId((d) => d.blurb);
export const vendorCopies = (v: VendorType): number => VENDOR_TARGET[v] + SPARE_TILES;

// Nightly payout by chain size. A chain at its max size is Complete and pays more.
export const INCOMPLETE_PAYOUT: Readonly<Record<number, number>> = { 1: 10, 2: 20, 3: 40, 4: 60, 5: 80 };
export const COMPLETE_PAYOUT: Readonly<Record<number, number>> = { 3: 50, 4: 80, 5: 110, 6: 140 };

export interface NightSchedule {
  /** Plot deeds dealt to each player. */
  readonly deal: number;
  /** Plot deeds each player keeps (the rest go back into the deck). */
  readonly keep: number;
  /** Stall tiles each player draws. */
  readonly tiles: number;
}

const flat = (deal: number, keep: number, tiles: number): NightSchedule => ({ deal, keep, tiles });

// Index = night - 1.
export const SCHEDULES: Readonly<Record<number, readonly NightSchedule[]>> = {
  3: [flat(7, 5, 7), ...Array(5).fill(flat(6, 4, 4))],
  4: [flat(6, 4, 6), ...Array(5).fill(flat(5, 3, 3))],
  5: [flat(5, 3, 5), flat(5, 3, 3), flat(5, 3, 3), flat(4, 2, 2), flat(4, 2, 2), flat(4, 2, 2)],
};

export const scheduleFor = (players: number, night: number): NightSchedule =>
  SCHEDULES[players]?.[night - 1] ?? flat(0, 0, 0);

// Market map: a letter = a plot in that zone, '.' = walkway or empty lot.
// Chains only connect inside one zone. Plots are numbered zone by zone.
export const MARKET_MAP = [
  '.AA..BBB.CCC..DDDD',
  '.AAA.BBB.CCC..DDDD',
  'AAAA.BB..CCC..DDDD',
  'AAA..BB...CCC...DD',
  'AAA..BB...CCC...DD',
  '..................',
  '.....EE..FFFF.....',
  '.....EE..FFFF.....',
  '.....EEE.FFFF.....',
  '.....EEE.FFF......',
  '......EE..........',
] as const;
