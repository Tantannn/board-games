import { describe, expect, it } from 'vitest';
import { displayNames } from '../table/players/playerNames';

describe('displayNames', () => {
  it('uses typed names and falls back to Player N', () => {
    expect(displayNames(['0', '1'], [{ id: 0, name: 'Minh' }, { id: 1 }])).toEqual({ '0': 'Minh', '1': 'Player 2' });
    expect(displayNames(['0'], undefined)).toEqual({ '0': 'Player 1' });
  });

  it('tells apart players who share a name', () => {
    expect(displayNames(['0', '1'], [{ id: 0, name: 'Player' }, { id: 1, name: 'Player' }]))
      .toEqual({ '0': 'Player (1)', '1': 'Player (2)' });
  });
});
