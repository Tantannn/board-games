import { describe, expect, it } from 'vitest';
import { describeLog } from '../describeLog';

const names = { '0': 'An', '1': 'Binh' };

describe('describeLog', () => {
  it('renders each event kind with actor, icon and tone', () => {
    expect(describeLog({ kind: 'deal', a: '0', b: '1' }, names))
      .toMatchObject({ who: '0', tone: 'big', text: 'made a deal with Binh.' });
    expect(describeLog({ kind: 'income', night: 2, amounts: { '0': 80, '1': 0 } }, names))
      .toMatchObject({ who: null, tone: 'big', text: 'Night 2 earnings: An +80, Binh +0' });
    expect(describeLog({ kind: 'declined', from: '0', to: '1' }, names))
      .toMatchObject({ who: '1', text: "declined An's offer." });
    expect(describeLog({ kind: 'placed', player: '0', vendor: 'boba', stall: 4 }, names))
      .toMatchObject({ who: '0', tone: 'minor', text: 'opened Boba Stand on plot 5.' });
    expect(describeLog({ kind: 'dealt', night: 1, stalls: 7, vendors: 7, lead: '1' }, names))
      .toMatchObject({ who: '1', icon: '🃏' });
  });
});
