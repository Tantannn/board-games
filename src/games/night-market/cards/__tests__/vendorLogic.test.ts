import { describe, expect, it } from 'vitest';
import { countVendors, subtractVendors } from '../vendorLogic';

describe('countVendors', () => {
  it('groups in fixed type order', () => {
    expect(countVendors(['satay', 'boba', 'satay'])).toEqual([
      { vendor: 'boba', count: 1 },
      { vendor: 'satay', count: 2 },
    ]);
  });
});

describe('subtractVendors', () => {
  it('removes one copy per used card', () => {
    expect(subtractVendors(['boba', 'boba', 'dumplings'], ['boba'])).toEqual(['boba', 'dumplings']);
  });
  it('ignores cards not in hand', () => {
    expect(subtractVendors(['boba'], ['dumplings'])).toEqual(['boba']);
  });
});
