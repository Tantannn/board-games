import { describe, expect, it } from 'vitest';
import { matchesFilter } from '../gameFilter';

const range = (minPlayers: number, maxPlayers: number) => ({ minPlayers, maxPlayers });

describe('matchesFilter', () => {
  it('keeps everything for "all"', () => {
    expect(matchesFilter(range(3, 5), 'all')).toBe(true);
  });

  it('2 players needs a game that can seat two', () => {
    expect(matchesFilter(range(2, 4), '2')).toBe(true);
    expect(matchesFilter(range(3, 5), '2')).toBe(false);
  });

  it('3-5 matches any overlap with 3..5', () => {
    expect(matchesFilter(range(2, 2), '3-5')).toBe(false);
    expect(matchesFilter(range(2, 3), '3-5')).toBe(true);
    expect(matchesFilter(range(5, 8), '3-5')).toBe(true);
    expect(matchesFilter(range(6, 8), '3-5')).toBe(false);
  });

  it('6+ needs room for six', () => {
    expect(matchesFilter(range(3, 5), '6+')).toBe(false);
    expect(matchesFilter(range(3, 6), '6+')).toBe(true);
  });
});
