import type { WorkshopId } from '../../constants';

/** Percent of the board image (4:3), measured from the artwork. */
export interface Point { readonly x: number; readonly y: number }

const COLUMN_X: Readonly<Record<WorkshopId, number>> = {
  obsidian: 24.9, sunburst: 40.6, frost: 56.2, verdant: 71.9, crimson: 87.6,
};
const ROW_Y = [36.9, 51.8, 66.8, 81.75] as const;

/** Diameter of a prestige slot, as percent of the board width. */
export const TOKEN_SIZE = 9.4;
/** The highlight band behind one Conclave row. */
export const ROW_BAND = { x: 50.5, w: 92, h: 14.6 } as const;

export const cellPoint = (row: number, workshop: WorkshopId): Point =>
  ({ x: COLUMN_X[workshop], y: ROW_Y[row] ?? ROW_Y[0] });

export const rowY = (row: number): number => ROW_Y[row] ?? ROW_Y[0];
