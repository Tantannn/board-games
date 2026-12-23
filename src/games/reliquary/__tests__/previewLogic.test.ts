import { describe, expect, it } from 'vitest';
import { CARDS } from '../rules/cards';
import { emptyRow } from '../rules/valuationLogic';
import { auctionsLeftMax, conclavesLeft } from '../rules/progressLogic';
import { previewBid } from '../rules/previewLogic';
import { rankStandings, relicsValueNow } from '../rules/standingsLogic';

const sunburst = CARDS.findIndex((c) => c.workshop === 'sunburst');
const frost = CARDS.findIndex((c) => c.workshop === 'frost');

describe('progress', () => {
  it('counts the current Conclave', () => {
    expect(conclavesLeft(1)).toBe(4);
    expect(conclavesLeft(4)).toBe(1);
  });
  it('sums hands and deck', () => expect(auctionsLeftMax({ 0: 3, 1: 2 }, 10)).toBe(15));
});

describe('standings', () => {
  const played = { ...emptyRow(), sunburst: 2 };
  it('values relics under provisional tokens', () => {
    expect(relicsValueNow([sunburst, frost], [], played)).toBe(30);
  });
  it('ranks by relics when cash is hidden, by total when known', () => {
    const won = { 0: [frost], 1: [sunburst] };
    expect(rankStandings(['0', '1'], { 0: 100, 1: null }, { '0': [frost], '1': [sunburst] }, [], played).map((r) => r.id)).toEqual(['1', '0']);
    expect(rankStandings(['0', '1'], { 0: 100, 1: 50 }, { '0': won[0], '1': won[1] }, [], played)[0]?.id).toBe('0');
  });
});

describe('previewBid', () => {
  it('gives cash after and net', () => expect(previewBid(100, 30, 50)).toEqual({ cashAfter: 70, net: 20 }));
});
