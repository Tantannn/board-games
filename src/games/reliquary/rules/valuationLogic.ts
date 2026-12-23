import { TOKENS, WORKSHOP_IDS, type WorkshopId } from '../constants';
import type { Row } from '../types';

export const emptyRow = (): Row => ({ obsidian: 0, sunburst: 0, frost: 0, verdant: 0, crimson: 0 });

/** Top three Workshops with at least one card; ties go to the leftmost (stable sort). */
export const rankWorkshops = (played: Readonly<Row>): WorkshopId[] =>
  WORKSHOP_IDS.filter((w) => played[w] > 0).sort((a, b) => played[b] - played[a]).slice(0, TOKENS.length);

export const prestigeRow = (played: Readonly<Row>): Row => {
  const row = emptyRow();
  rankWorkshops(played).forEach((w, i) => { row[w] = TOKENS[i] ?? 0; });
  return row;
};

/** What one Artifact sells for after the latest Conclave: the column total, or 0 outside the Top 3. */
export const artifactValue = (board: readonly Row[], workshop: WorkshopId): number =>
  board.at(-1)?.[workshop] ? board.reduce((sum, row) => sum + row[workshop], 0) : 0;
