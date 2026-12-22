import { describe, expect, it } from 'vitest';
import { buildBag } from '../bag/bagLogic';
import { TILES, type TileId } from '../constants';
import {
  craftPoints, extremes, landmarkSetPoints, landmarkVarietyPoints, pickWinners, scoreSeason, sumLines,
} from '../scoring/scoringLogic';
import type { ScoreLine } from '../types';
import { isValidChoice, planSetback } from '../setbacks/setbackLogic';

const times = (id: TileId, n: number): TileId[] => Array<TileId>(n).fill(id);
const total = (lines: readonly ScoreLine[] | undefined) => sumLines(lines ?? []);

describe('bag', () => {
  it('holds exactly 180 tiles with the printed copy counts', () => {
    const bag = buildBag();
    expect(bag).toHaveLength(180);
    expect(bag.filter((t) => t === 'bell')).toHaveLength(TILES.bell.copies);
    expect(bag.filter((t) => t === 'banditRaid')).toHaveLength(4);
  });
});

describe('extremes', () => {
  it('ties share, all tied scores nothing', () => {
    expect(extremes({ a: 3, b: 3, c: 1 }, 5, -2)).toEqual({ a: 5, b: 5, c: -2 });
    expect(extremes({ a: 2, b: 2 }, 5, -2)).toEqual({ a: 0, b: 0 });
  });
});

describe('season scoring', () => {
  it('scores Brokers, Camels, Routes (needs a Camel), Gold and discards the right kinds', () => {
    const { lines, kept } = scoreSeason({
      a: [...times('broker', 2), ...times('camel', 1), ...times('route', 3), 'gold', 'silk', 'patron'],
      b: [...times('route', 4), 'patron'],
    });
    // a: 2*2 brokers + 1 camel + 3 routes + 3 gold + craft(1 type = 0)
    expect(total(lines.a)).toBe(4 + 1 + 3 + 3);
    // b: routes locked without a camel; patrons tied so no bonus
    expect(total(lines.b)).toBe(-5);
    expect(kept.a).toEqual([...times('route', 3), 'patron']);
  });

  it('craft goods scale with distinct types, duplicates add nothing', () => {
    expect(craftPoints([])).toBe(-5);
    expect(craftPoints(['silk', 'silk', 'spices'])).toBe(0);
    expect(craftPoints(['silk', 'spices', 'porcelain'])).toBe(5);
    expect(craftPoints(['silk', 'spices', 'porcelain', 'glassware', 'calligraphy'])).toBe(15);
  });

  it('patrons: most +5, fewest -2', () => {
    const { lines } = scoreSeason({ a: times('patron', 3), b: times('patron', 1), c: times('patron', 2) });
    expect(lines.a?.find((l) => l.key === 'patrons')?.points).toBe(5);
    expect(lines.b?.find((l) => l.key === 'patrons')?.points).toBe(-2);
    expect(lines.c?.find((l) => l.key === 'patrons')).toBeUndefined();
  });
});

describe('landmarks', () => {
  const eight: TileId[] = ['caravanserai', 'minaret', 'pagoda', 'watchtower', 'grandGate', 'spiceDome', 'terracottaTomb', 'observatory'];
  it('variety: 1 pt per type up to 6, then 10 and 15', () => {
    expect(landmarkVarietyPoints(eight.slice(0, 4))).toBe(4);
    expect(landmarkVarietyPoints(eight.slice(0, 7))).toBe(10);
    expect(landmarkVarietyPoints(eight)).toBe(15);
  });
  it('sets: per type, non-cumulative', () => {
    expect(landmarkSetPoints([...times('minaret', 3), ...times('pagoda', 5), 'watchtower'])).toBe(5 + 15);
  });
});

describe('setbacks', () => {
  it('Sandstorm takes Camels before Routes', () => {
    const plan = planSetback('sandstorm', ['route', 'camel', 'route']);
    expect(plan).toEqual({ kind: 'auto', discard: ['camel', 'route'] });
  });
  it('takes what exists when fewer than two', () => {
    expect(planSetback('rivalIntrigue', ['patron'])).toEqual({ kind: 'auto', discard: ['patron'] });
    expect(planSetback('rivalIntrigue', [])).toEqual({ kind: 'auto', discard: [] });
  });
  it('Tremor lets the victim choose when types differ', () => {
    const plan = planSetback('tremor', ['minaret', 'pagoda', 'pagoda']);
    expect(plan.kind).toBe('choose');
    if (plan.kind !== 'choose') return;
    expect(isValidChoice(plan, ['minaret', 'pagoda'])).toBe(true);
    expect(isValidChoice(plan, ['minaret', 'minaret'])).toBe(false);
    expect(isValidChoice(plan, ['pagoda'])).toBe(false);
  });
});

describe('winner', () => {
  it('highest score, tie goes to the highest Seal', () => {
    expect(pickWinners([{ id: 'a', score: 20, topSeal: 9 }, { id: 'b', score: 20, topSeal: 12 }, { id: 'c', score: 5, topSeal: 16 }])).toEqual(['b']);
  });
});
