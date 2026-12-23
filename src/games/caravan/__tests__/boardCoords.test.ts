import { describe, expect, it } from 'vitest';
import { MARKET_MAX, SEASONS, SETUP_BY_PLAYERS } from '../constants';
import {
  CENTER_POINT, CENTER_SIZE, MARKET_SLOT, MARKET_SLOTS, TRACK_CELLS, marketPoint, seasonPoint, trackPoint,
} from '../table/market/boardCoords';

const range = (n: number) => Array.from({ length: n }, (_, i) => i);

describe('Caravan board coordinates', () => {
  it('has a market slot for every tile the rules allow', () => {
    expect(MARKET_SLOTS).toBe(MARKET_MAX);
  });

  it('has a departure cell for the longest track and a dial for every season', () => {
    expect(TRACK_CELLS).toBeGreaterThanOrEqual(Math.max(...Object.values(SETUP_BY_PLAYERS).map((s) => s.bells)));
    for (const n of range(SEASONS)) expect(seasonPoint(n + 1).x).toBeGreaterThan(0);
  });

  it('runs every row left to right inside the board', () => {
    for (const points of [range(TRACK_CELLS).map(trackPoint), range(MARKET_SLOTS).map(marketPoint)]) {
      const xs = points.map((p) => p.x);
      expect(xs).toEqual([...xs].sort((a, b) => a - b));
      expect(Math.max(...xs)).toBeLessThan(100);
    }
    expect(marketPoint(0).x - MARKET_SLOT.w / 2).toBeGreaterThan(0);
    expect(CENTER_POINT.x + CENTER_SIZE / 2).toBeLessThan(100);
  });
});
