import { describe, expect, it } from 'vitest';
import { seatStatus } from '../seatStatus';

const seats = [
  { id: 0, isConnected: true },
  { id: 1, isConnected: false },
  { id: 2 },
];

describe('seatStatus', () => {
  it('marks dropped and never-connected seats offline, connected seats null', () => {
    expect(seatStatus(['0', '1', '2'], seats)).toEqual({ '0': null, '1': 'offline', '2': 'offline' });
  });

  it('quit wins over offline', () => {
    expect(seatStatus(['0', '1'], seats, ['1'])).toEqual({ '0': null, '1': 'quit' });
  });

  it('treats everyone as present when there is no match data', () => {
    expect(seatStatus(['0', '1'], undefined)).toEqual({ '0': null, '1': null });
  });
});
