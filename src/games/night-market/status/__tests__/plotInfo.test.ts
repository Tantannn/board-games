import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { VENDOR_TARGET, type VendorType } from '../../constants';
import { t } from '../../messages';
import { MARKET } from '../../plots/marketLayout';
import { groupIncome } from '../../scoring/scoringLogic';
import { PlotInfo } from '../PlotInfo';

/** `size` connected plots, found by walking the map. */
const chainOf = (size: number): readonly number[] => {
  for (let start = 0; start < MARKET.neighbours.length; start++) {
    const seen = [start];
    for (const at of seen) seen.push(...(MARKET.neighbours[at] ?? []).filter((n) => !seen.includes(n)));
    if (seen.length >= size) return seen.slice(0, size);
  }
  throw new Error(`no chain of ${size}`);
};

describe('PlotInfo', () => {
  it('shows what an over-long chain really earns', () => {
    const vendor = (Object.keys(VENDOR_TARGET) as VendorType[]).sort((a, b) => VENDOR_TARGET[a] - VENDOR_TARGET[b])[0] as VendorType;
    const max = VENDOR_TARGET[vendor];
    const chain = chainOf(max + 1);
    const stalls = MARKET.neighbours.map((_, i) => (chain.includes(i) ? { owner: '0', vendor } : { owner: null, vendor: null }));
    const html = renderToStaticMarkup(createElement(PlotInfo, { stalls, plot: chain[0] ?? 0, names: { 0: 'An' } }));
    expect(html).toContain(t('plotChain', { size: max + 1, max, pays: groupIncome(max + 1, max) }));
  });
});
