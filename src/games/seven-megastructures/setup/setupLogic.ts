export const BOARD_SIDES = ['A', 'B'] as const;
export type BoardSide = (typeof BOARD_SIDES)[number];
export interface Setup { readonly side: BoardSide }

export const DEFAULT_SETUP: Setup = { side: 'A' };

/** Room options arrive as untyped setupData. */
export const parseSetup = (data: unknown): Setup =>
  typeof data === 'object' && data !== null && 'side' in data && (data as { side: unknown }).side === 'B'
    ? { side: 'B' }
    : DEFAULT_SETUP;
