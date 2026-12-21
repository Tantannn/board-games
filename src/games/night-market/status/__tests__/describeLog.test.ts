import { describe, expect, it } from 'vitest';
import { describeLog } from '../describeLog';

const names = { '0': 'An', '1': 'Binh' };

describe('describeLog', () => {
  it('renders each event kind with player names', () => {
    expect(describeLog({ kind: 'deal', a: '0', b: '1' }, names)).toBe('An and Binh made a deal.');
    expect(describeLog({ kind: 'income', night: 2, amounts: { '0': 800, '1': 0 } }, names))
      .toBe('Night 2 income: An +800, Binh +0');
    expect(describeLog({ kind: 'declined', from: '0', to: '1' }, names)).toBe("Binh declined An's offer.");
    expect(describeLog({ kind: 'dealt', night: 1, stalls: 5, vendors: 3 }, names))
      .toBe('Night 1: 5 stalls and 3 vendors dealt each.');
  });
});
