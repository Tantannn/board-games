import { CARDS } from './cards';
import type { WorkshopId } from '../constants';
import type { Row } from '../types';
import { artifactValue, prestigeRow } from './valuationLogic';

/** The board as it would stand if the Conclave ended now (public data only). */
export const provisionalBoard = (board: readonly Row[], played: Readonly<Row>): Row[] => [...board, prestigeRow(played)];

export const workshopValueNow = (board: readonly Row[], played: Readonly<Row>, workshop: WorkshopId): number =>
  artifactValue(provisionalBoard(board, played), workshop);

/** What a set of Artifacts would sell for if the Conclave ended now. */
export const relicsValueNow = (cards: readonly number[], board: readonly Row[], played: Readonly<Row>): number => {
  const next = provisionalBoard(board, played);
  return cards.reduce((sum, c) => {
    const def = CARDS[c];
    return def ? sum + artifactValue(next, def.workshop) : sum;
  }, 0);
};

export interface Standing {
  readonly id: string;
  readonly cash: number | null;
  readonly relics: number;
  /** Cash plus relic value; null while the cash is hidden. */
  readonly total: number | null;
}

/** Ranked by total when every cash is known, otherwise by relic value (hidden cash is never guessed). */
export const rankStandings = (
  ids: readonly string[], cash: Readonly<Record<string, number | null>>,
  won: Readonly<Record<string, readonly number[]>>, board: readonly Row[], played: Readonly<Row>,
): Standing[] => {
  const rows = ids.map((id): Standing => {
    const c = cash[id] ?? null;
    const relics = relicsValueNow(won[id] ?? [], board, played);
    return { id, cash: c, relics, total: c === null ? null : c + relics };
  });
  const allKnown = rows.every((r) => r.total !== null);
  const key = (r: Standing): number => (allKnown ? (r.total ?? 0) : r.relics);
  return rows.sort((a, b) => key(b) - key(a));
};
