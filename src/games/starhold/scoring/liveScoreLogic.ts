import type { SectorId } from '../constants';
import { stationSize } from '../sectors/sectorLogic';
import type { PlayerState } from '../types';
import { scoreStation, type ScoreBreakdown } from './scoringLogic';

/** The public slice of the table that scoring needs (nothing hidden). */
export interface PublicScoreTable {
  readonly round: number;
  readonly goal: number;
  readonly chip: string;
  readonly completed: readonly string[];
  readonly players: Readonly<Record<string, PlayerState>>;
  readonly handSizes: Readonly<Record<string, number>>;
  /** The viewer's own hand; other hands are only known by size. */
  readonly hand: readonly SectorId[];
}

// Placeholder for a hidden card: worth nothing, so a hidden Encrypted Cache is never guessed.
const HIDDEN: SectorId = 'stargate';

const handFor = (table: PublicScoreTable, id: string, me: string): readonly SectorId[] =>
  id === me ? table.hand : Array.from({ length: table.handSizes[id] ?? 0 }, () => HIDDEN);

/** Score now, from public data only. Other players' hidden Encrypted Cache bonus is not included. */
export const liveScores = (table: PublicScoreTable, me: string): Record<string, ScoreBreakdown> =>
  Object.fromEntries(Object.entries(table.players).map(([id, p]) => {
    const rank = table.completed.indexOf(id);
    return [id, scoreStation({
      station: p.station, hand: handFor(table, id, me), credits: p.credits, tucked: p.tucked,
      hasChip: table.chip === id, finishRank: rank < 0 ? null : rank, marks: p.marks, goal: table.goal,
      anomalyWild: p.anomalyRound !== null && p.anomalyRound < table.round,
    })];
  }));

export interface BuildPreview {
  /** Change in your score if you build the card now. */
  readonly points: number;
  /** Change in your Credits (the cost you pay). */
  readonly credits: number;
  /** Sectors still needed to finish after building. */
  readonly sectorsToGoal: number;
}

/** What building `card` for `pay` Credits would do to your own score. Uses your real hand. */
export const previewBuild = (table: PublicScoreTable, me: string, card: SectorId, pay: number): BuildPreview | null => {
  const p = table.players[me];
  if (!p) return null;
  const before = liveScores(table, me)[me];
  const hand = table.hand.filter((_, i) => i !== table.hand.indexOf(card));
  const after = liveScores({
    ...table, hand,
    players: { ...table.players, [me]: {
      ...p, credits: p.credits - pay, station: [...p.station, card],
      anomalyRound: card === 'anomalyZone' ? table.round : p.anomalyRound,
    } },
    handSizes: { ...table.handSizes, [me]: hand.length },
  }, me)[me];
  if (!before || !after) return null;
  return {
    points: after.total - before.total, credits: -pay,
    sectorsToGoal: Math.max(0, table.goal - stationSize([...p.station, card])),
  };
};
