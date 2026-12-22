import {
  BROKER_POINTS, CAMEL_POINTS, CRAFT_IDS, CRAFT_POINTS, GOLD_POINTS, LANDMARK_IDS, LANDMARK_SET_POINTS,
  LANDMARK_VARIETY_POINTS, PATRON_FEWEST, PATRON_MOST, ROUTE_POINTS, SEAL_HIGHEST, SEAL_LOWEST, tileKind,
  type TileId, type TileKind,
} from '../constants';
import type { ScoreKey, ScoreLine } from '../types';

export const countKind = (tiles: readonly TileId[], kind: TileKind): number =>
  tiles.filter((t) => tileKind(t) === kind).length;

const distinctOf = (tiles: readonly TileId[], ids: readonly TileId[]): number =>
  ids.filter((id) => tiles.includes(id)).length;

/** Most/highest holders gain `top`, fewest/lowest gain `bottom` (negative). Ties share; all tied = nothing. */
export const extremes = (
  values: Readonly<Record<string, number>>, top: number, bottom: number,
): Record<string, number> => {
  const list = Object.values(values);
  const max = Math.max(...list);
  const min = Math.min(...list);
  return Object.fromEntries(Object.entries(values).map(([id, v]) => [
    id, max === min ? 0 : (v === max ? top : 0) + (v === min ? bottom : 0),
  ]));
};

export const craftPoints = (tiles: readonly TileId[]): number =>
  CRAFT_POINTS[distinctOf(tiles, CRAFT_IDS)] ?? 0;

export const landmarkVarietyPoints = (tiles: readonly TileId[]): number =>
  LANDMARK_VARIETY_POINTS[distinctOf(tiles, LANDMARK_IDS)] ?? 0;

// Non-cumulative per type: 3, 4 or 5 identical copies score only the top bonus reached.
export const landmarkSetPoints = (tiles: readonly TileId[]): number =>
  LANDMARK_IDS.reduce((sum, id) => sum + (LANDMARK_SET_POINTS[tiles.filter((t) => t === id).length] ?? 0), 0);

const withoutKinds = (tiles: readonly TileId[], gone: readonly TileKind[]): TileId[] =>
  tiles.filter((t) => !gone.includes(tileKind(t)));

export interface SeasonScoring {
  readonly lines: Record<string, ScoreLine[]>;
  /** Tableaus after this scoring's discards (Patrons, Routes and Landmarks stay). */
  readonly kept: Record<string, TileId[]>;
}

const push = (lines: Record<string, ScoreLine[]>, id: string, key: ScoreKey, points: number) => {
  if (points !== 0) (lines[id] ??= []).push({ key, points });
};

/** Regular end-of-Season scoring. Landmarks wait for the final Season. */
export const scoreSeason = (tableaus: Readonly<Record<string, readonly TileId[]>>): SeasonScoring => {
  const ids = Object.keys(tableaus);
  const lines: Record<string, ScoreLine[]> = Object.fromEntries(ids.map((id) => [id, []]));
  const patrons = extremes(
    Object.fromEntries(ids.map((id) => [id, countKind(tableaus[id] ?? [], 'patron')])), PATRON_MOST, PATRON_FEWEST,
  );
  for (const id of ids) {
    const tiles = tableaus[id] ?? [];
    const camels = countKind(tiles, 'camel');
    push(lines, id, 'brokers', countKind(tiles, 'broker') * BROKER_POINTS);
    push(lines, id, 'patrons', patrons[id] ?? 0);
    push(lines, id, 'camels', camels * CAMEL_POINTS);
    push(lines, id, 'routes', camels > 0 ? countKind(tiles, 'route') * ROUTE_POINTS : 0);
    push(lines, id, 'gold', countKind(tiles, 'gold') * GOLD_POINTS);
    push(lines, id, 'craft', craftPoints(tiles));
  }
  const kept = Object.fromEntries(ids.map((id) => [
    id, withoutKinds(tableaus[id] ?? [], ['broker', 'camel', 'gold', 'craft']),
  ]));
  return { lines, kept };
};

/** Season scoring as if it ended now; Landmarks only when they would count (or for a whole-game projection). */
export const projectedLines = (
  tableaus: Readonly<Record<string, readonly TileId[]>>, withLandmarks: boolean,
): Record<string, ScoreLine[]> => {
  const { lines } = scoreSeason(tableaus);
  if (!withLandmarks) return lines;
  for (const id of Object.keys(tableaus)) {
    const tiles = tableaus[id] ?? [];
    push(lines, id, 'landmarkVariety', landmarkVarietyPoints(tiles));
    push(lines, id, 'landmarkSets', landmarkSetPoints(tiles));
  }
  return lines;
};

/** Season 3 extras: Landmarks and the leftover Seal totals (all Seals, faceup or not). */
export const scoreFinal = (
  tableaus: Readonly<Record<string, readonly TileId[]>>, sealTotals: Readonly<Record<string, number>>,
): Record<string, ScoreLine[]> => {
  const lines: Record<string, ScoreLine[]> = {};
  const seals = extremes(sealTotals, SEAL_HIGHEST, SEAL_LOWEST);
  for (const id of Object.keys(tableaus)) {
    const tiles = tableaus[id] ?? [];
    lines[id] = [];
    push(lines, id, 'landmarkVariety', landmarkVarietyPoints(tiles));
    push(lines, id, 'landmarkSets', landmarkSetPoints(tiles));
    push(lines, id, 'sealTotal', seals[id] ?? 0);
  }
  return lines;
};

export const sumLines = (lines: readonly ScoreLine[]): number => lines.reduce((s, l) => s + l.points, 0);

export interface Contender { readonly id: string; readonly score: number; readonly topSeal: number }

/** Highest score wins; a tie goes to the single highest-numbered Seal. */
export const pickWinners = (players: readonly Contender[]): string[] => {
  const best = Math.max(...players.map((p) => p.score));
  const tied = players.filter((p) => p.score === best);
  const topSeal = Math.max(...tied.map((p) => p.topSeal));
  return tied.filter((p) => p.topSeal === topSeal).map((p) => p.id);
};
