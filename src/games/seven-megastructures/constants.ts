export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 7;

export const RAW = ['carbon', 'titanium', 'silicon', 'plasma'] as const;
export const REFINED = ['optics', 'data', 'nanoweave'] as const;
export const RESOURCE_IDS = [...RAW, ...REFINED] as const;
export type ResourceId = (typeof RESOURCE_IDS)[number];
export const isRaw = (r: ResourceId): boolean => (RAW as readonly string[]).includes(r);

export type Side = 'left' | 'right';

export const COLORS = ['brown', 'grey', 'blue', 'yellow', 'red', 'green', 'purple'] as const;
export const SYMBOLS = ['astrophysics', 'cybernetics', 'xenobiology'] as const;

export const START_CREDITS = 3;
export const HAND_SIZE = 7;
export const SCRAP_CREDITS = 3;
export const TRADE_PRICE = 2;
export const DISCOUNT_PRICE = 1;
export const CREDITS_PER_PRESTIGE = 3;
export const SET_BONUS = 7;
export const SYNDICATE_EXTRA = 2;
export const ATTRITION_VALUE = 1;
/** Victory token value per Epoch. */
export const VICTORY_VALUE = [1, 3, 5] as const;
/** Epochs I and III pass hands left; Epoch II right. */
export const PASS_LEFT = [true, false, true] as const;

export const ACTIONS = ['build', 'stage', 'scrap', 'free'] as const;
