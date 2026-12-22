import { describe, expect, it } from 'vitest';
import { projectedLines, sumLines } from '../scoring/scoringLogic';
import { tileHint } from '../table/players/tileHints';
import type { TileId } from '../constants';

const tableaus: Record<string, TileId[]> = {
  a: ['patron', 'patron', 'route', 'silk', 'silk', 'minaret'],
  b: ['patron', 'camel', 'gold'],
};

describe('tileHint', () => {
  it('Trade Routes say they are locked until a Pack Camel arrives', () => {
    expect(tileHint('route', 'a', tableaus).join(' ')).toMatch(/Locked: 0 now/);
    expect(tileHint('route', 'b', { b: ['route', 'camel'] }).join(' ')).toMatch(/Unlocked: \+1 now/);
  });
  it('Patrons report the lead', () => {
    expect(tileHint('patron', 'a', tableaus).join(' ')).toMatch(/the most: \+5/);
    expect(tileHint('patron', 'b', tableaus).join(' ')).toMatch(/−2 now/);
  });
  it('Craft Goods show the next threshold, duplicates add nothing', () => {
    const lines = tileHint('silk', 'a', tableaus).join(' ');
    expect(lines).toMatch(/1 of 5 types: 0 now/);
    expect(lines).toMatch(/Collect 2 more type\(s\) to reach \+5/);
  });
  it('Landmarks explain they score at game end', () => {
    expect(tileHint('minaret', 'a', tableaus).join(' ')).toMatch(/end of Season 3/);
  });
});

describe('projectedLines', () => {
  it('includes Landmarks only when asked', () => {
    expect(sumLines(projectedLines({ a: ['minaret'] }, false).a ?? [])).toBe(-5);
    expect(sumLines(projectedLines({ a: ['minaret'] }, true).a ?? [])).toBe(-5 + 1);
  });
});
