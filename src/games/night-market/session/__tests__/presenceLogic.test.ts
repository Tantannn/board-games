import { describe, expect, it } from 'vitest';
import { presenceChanges, presenceFromMatch } from '../presenceLogic';

const seen = (...ids: string[]) => new Set(ids);

describe('presenceChanges', () => {
  it('reports nothing for the first snapshot', () => {
    expect(presenceChanges(null, { '0': true }, seen())).toEqual([]);
  });

  it('reports disconnects and returns', () => {
    expect(presenceChanges({ '0': true, '1': true }, { '0': false, '1': true }, seen('0', '1')))
      .toEqual([{ id: '0', online: false }]);
    expect(presenceChanges({ '0': false }, { '0': true }, seen('0'))).toEqual([{ id: '0', online: true }]);
  });

  it('does not call a first-ever connection "back"', () => {
    expect(presenceChanges({ '1': false }, { '1': true }, seen())).toEqual([]);
  });
});

describe('presenceFromMatch', () => {
  it('treats never-connected seats as offline', () => {
    expect(presenceFromMatch([{ id: 0, isConnected: true }, { id: 1 }])).toEqual({ '0': true, '1': false });
    expect(presenceFromMatch(undefined)).toEqual({});
  });
});
