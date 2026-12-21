import { describe, expect, it } from 'vitest';
import { countVendors, subtractVendors } from '../vendorLogic';

describe('countVendors', () => {
  it('groups in fixed type order', () => {
    expect(countVendors(['toys', 'tea', 'toys'])).toEqual([
      { vendor: 'tea', count: 1 },
      { vendor: 'toys', count: 2 },
    ]);
  });
});

describe('subtractVendors', () => {
  it('removes one copy per used card', () => {
    expect(subtractVendors(['tea', 'tea', 'fruit'], ['tea'])).toEqual(['tea', 'fruit']);
  });
  it('ignores cards not in hand', () => {
    expect(subtractVendors(['tea'], ['fruit'])).toEqual(['tea']);
  });
});
