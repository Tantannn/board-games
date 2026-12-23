import { describe, expect, it } from 'vitest';
import { CONCLAVES, WORKSHOP_IDS } from '../constants';
import { TOKEN_SIZE, cellPoint } from '../table/standings/boardCoords';

describe('valuation board coordinates', () => {
  it('has a slot for every Conclave and Workshop, inside the board', () => {
    for (let row = 0; row < CONCLAVES; row++) {
      for (const w of WORKSHOP_IDS) {
        const p = cellPoint(row, w);
        expect(p.x - TOKEN_SIZE / 2).toBeGreaterThan(0);
        expect(p.x + TOKEN_SIZE / 2).toBeLessThan(100);
        expect(p.y).toBeGreaterThan(0);
        expect(p.y).toBeLessThan(100);
      }
    }
  });

  it('runs Workshops left to right in tie-break order and Conclaves top to bottom', () => {
    const xs = WORKSHOP_IDS.map((w) => cellPoint(0, w).x);
    expect(xs).toEqual([...xs].sort((a, b) => a - b));
    expect(cellPoint(3, 'obsidian').y).toBeGreaterThan(cellPoint(0, 'obsidian').y);
  });
});
