import { describe, expect, it } from 'vitest';
import { MARKET_MAP } from '../../constants';
import { MARKET, parseLayout } from '../marketLayout';

describe('parseLayout', () => {
  it('numbers stalls block by block and maps cells', () => {
    const l = parseLayout(['AB', 'A.']);
    expect(l.blockOf).toEqual(['A', 'A', 'B']);
    expect(l.cells).toEqual([0, 2, 1, null]);
  });

  it('links orthogonal stalls of the same block only', () => {
    const l = parseLayout(['AAB', '.A.']);
    expect(l.neighbours[0]).toEqual([1]); // A(0,0) → A(0,1); not across the alley
    expect([...(l.neighbours[1] ?? [])].sort()).toEqual([0, 2]);
    expect(l.neighbours[3]).toEqual([]); // B touches A but is another block
  });
});

describe('MARKET', () => {
  it('has rectangular rows', () => {
    expect(new Set(MARKET_MAP.map((r) => r.length)).size).toBe(1);
  });

  it('has 6 blocks and 95 stalls', () => {
    expect(new Set(MARKET.blockOf).size).toBe(6);
    expect(MARKET.blockOf).toHaveLength(95);
  });

  it('never links stalls across blocks', () => {
    MARKET.neighbours.forEach((ns, i) => {
      for (const n of ns) expect(MARKET.blockOf[n]).toBe(MARKET.blockOf[i]);
    });
  });
});
