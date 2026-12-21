// Tweak freely: all balance numbers for Night Market live here.
export const NIGHTS = 6;
export const START_COINS = 5000;
export const VENDORS_PER_NIGHT = 3;
export const VENDOR_COPIES = 18; // 8 types x 18 = 144 = 6 nights x 3 x 8 players
export const PARTIAL_RATE = 400; // per stall in an unfinished group
export const COMPLETE_RATE = 1500; // per stall in a finished set

export const VENDOR_TYPES = [
  'noodles', 'tea', 'skewers', 'dumplings', 'lanterns', 'fruit', 'toys', 'jewelry',
] as const;
export type VendorType = (typeof VENDOR_TYPES)[number];

export const VENDOR_TARGET = {
  noodles: 3, tea: 3, skewers: 4, dumplings: 4,
  lanterns: 5, fruit: 5, toys: 6, jewelry: 6,
} as const satisfies Record<VendorType, number>;

export const VENDOR_ICON = {
  noodles: '🍜', tea: '🍵', skewers: '🍢', dumplings: '🥟',
  lanterns: '🏮', fruit: '🍉', toys: '🪁', jewelry: '💍',
} as const satisfies Record<VendorType, string>;

// Market map: a letter = a stall in that block, '.' = alley or empty lot.
// Groups only connect inside one block. Stalls are numbered block by block.
export const MARKET_MAP = [
  'AAA...BBBB....CCC',
  'AAAA..B..B...CCCC',
  '.AAAA.BBBBB.CCCC.',
  '.AAA.....BB.CCC..',
  '..AA.....BB.CC...',
  '.................',
  'DDDDD..EEE..FF...',
  'D.D.D..EEE..FFF..',
  'D.D.D.EEEEE.FFFFF',
  'DDDDD..EEE....FFF',
  '...............FF',
] as const;
