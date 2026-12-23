export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 5;
export const START_CASH = 100;
export const CONCLAVES = 4;
/** The 5th card of one Workshop ends the Conclave. */
export const CLOSE_AT = 5;
/** Prestige for 1st, 2nd and 3rd place. */
export const TOKENS = [30, 20, 10] as const;

/** Board order, left to right: the leftmost wins ties. */
export const WORKSHOP_IDS = ['obsidian', 'sunburst', 'frost', 'verdant', 'crimson'] as const;
export type WorkshopId = (typeof WORKSHOP_IDS)[number];

export type AuctionType = 'open' | 'single' | 'sealed' | 'fixed' | 'paired';

/** New cards per player at the start of each Conclave. */
export const DEAL: Readonly<Record<number, readonly number[]>> = {
  3: [10, 6, 6, 0],
  4: [9, 4, 4, 0],
  5: [8, 3, 3, 0],
};
