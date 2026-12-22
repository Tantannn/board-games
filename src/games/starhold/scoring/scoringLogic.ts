import { BONUS, SECTOR_TYPES, type SectorId, type SectorType } from '../constants';
import { baseCost, hasSector, isComplete, sectorType } from '../sectors/sectorLogic';

export interface ScoreInput {
  readonly station: readonly SectorId[];
  readonly hand: readonly SectorId[];
  readonly credits: number;
  readonly tucked: number;
  /** Holo-Designer upgrades. */
  readonly marks: readonly SectorId[];
  readonly hasChip: boolean;
  /** 0 = first to finish, 1+ = later finisher in the last round, null = never finished. */
  readonly finishRank: number | null;
  /** Sectors needed to finish a station. */
  readonly goal: number;
  /** Anomaly Zone counts as a wild type unless it was built in the final round. */
  readonly anomalyWild: boolean;
}

export interface ScoreBreakdown {
  sectors: number;
  spectrum: number;
  online: number;
  experimental: number;
  upgrades: number;
  total: number;
}

const typeCounts = (station: readonly SectorId[]): Record<SectorType, number> => {
  const counts: Record<SectorType, number> = { command: 0, science: 0, industrial: 0, tactical: 0, experimental: 0 };
  for (const s of station) {
    if (s !== 'anomalyZone') counts[sectorType(s)]++;
  }
  return counts;
};

/** Anomaly Zone is a wild card: it fills the one missing type. */
export const hasFullSpectrum = (station: readonly SectorId[], anomalyWild = true): boolean => {
  const counts = typeCounts(station);
  const missing = SECTOR_TYPES.filter((t) => counts[t] === 0).length;
  return missing === 0 || (missing === 1 && anomalyWild && hasSector(station, 'anomalyZone'));
};

const experimentalBonus = (input: ScoreInput): number => {
  const { station, hand, credits, tucked, hasChip } = input;
  const counts = typeCounts(station);
  const purple = station.filter((s) => sectorType(s) === 'experimental').length;
  const wild = hasSector(station, 'anomalyZone') && input.anomalyWild ? 1 : 0;
  let pts = 0;
  if (hasSector(station, 'stargate')) pts += BONUS.stargate;
  if (hasSector(station, 'harmonicSpire')) pts += station.filter((s) => baseCost(s) % 2 === 1).length;
  if (hasSector(station, 'assemblyNexus') && Math.max(...SECTOR_TYPES.map((t) => counts[t])) + wild >= 3) {
    pts += BONUS.assemblyNexus;
  }
  if (hasSector(station, 'creditVault')) pts += credits;
  if (hasSector(station, 'titaniumMonolith') && purple === 1) pts += BONUS.titaniumMonolith;
  if (hasSector(station, 'starChartChamber')) pts += hand.length;
  if (hasSector(station, 'xenoVault')) pts += tucked;
  if (hasSector(station, 'holoMonument') && hasChip) pts += BONUS.holoMonument;
  if (hasSector(station, 'singularityCore')) pts += purple;
  if (hand.includes('encryptedCache')) pts += BONUS.encryptedCache;
  return pts;
};

export const scoreStation = (input: ScoreInput): ScoreBreakdown => {
  const sectors = input.station.reduce((sum, s) => sum + baseCost(s), 0);
  const spectrum = hasFullSpectrum(input.station, input.anomalyWild) ? BONUS.spectrum : 0;
  const finished = input.finishRank !== null && isComplete(input.station, input.goal);
  const finishBonus = input.finishRank === 0 ? BONUS.firstOnline : BONUS.laterOnline;
  const online = finished ? finishBonus : 0;
  const experimental = experimentalBonus(input);
  const upgrades = new Set(input.marks.filter((m) => input.station.includes(m))).size;
  return { sectors, spectrum, online, experimental, upgrades, total: sectors + spectrum + online + experimental + upgrades };
};

/** Highest total wins; a tie goes to the player who revealed the highest-ranked role in the last round. */
export const pickWinners = (
  entries: readonly { id: string; total: number; topRank: number }[],
): string[] => {
  const best = Math.max(...entries.map((e) => e.total));
  const top = entries.filter((e) => e.total === best);
  const highest = Math.max(...top.map((e) => e.topRank));
  return top.filter((e) => e.topRank === highest).map((e) => e.id);
};
