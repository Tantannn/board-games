import { describe, expect, it } from 'vitest';
import { NO_PICKS, pickPlayer, pickSlot, toAction } from '../table/play/pickLogic';

describe('marking cards', () => {
  it('marks and unmarks, and drops the oldest mark past the limit', () => {
    const two = pickPlayer('fog', pickPlayer('fog', NO_PICKS, '1'), '2');
    expect(toAction('fog', two)).toEqual({ kind: 'fog', a: '1', b: '2' });
    expect(pickPlayer('fog', two, '3').players).toEqual(['2', '3']);
    expect(toAction('fog', pickPlayer('fog', two, '1'))).toBeNull();
  });

  it('the Lamplighter picks one player or two tide cards, never both', () => {
    const one = pickSlot('look', pickPlayer('look', NO_PICKS, '1'), 0);
    expect(one).toEqual({ players: [], slots: [0] });
    expect(toAction('look', one)).toBeNull();
    expect(toAction('look', pickSlot('look', one, 2))).toEqual({ kind: 'lookTide', slots: [0, 2] });
    expect(toAction('look', pickPlayer('look', one, '1'))).toEqual({ kind: 'lookPlayer', player: '1' });
  });
});
