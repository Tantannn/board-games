// Tweak freely: all balance numbers for Night Market live here.
export const GRID_COLS = 12;
export const GRID_ROWS = 8;
export const NIGHTS = 5;
export const START_COINS = 5000;
export const VENDORS_PER_NIGHT = 3;
export const VENDOR_COPIES = 16;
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
