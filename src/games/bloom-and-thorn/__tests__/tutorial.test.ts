import { describe, expect, it } from 'vitest';
import { TUTORIAL } from '../tutorial';

describe('bloom and thorn tutorial', () => {
  it('has six slides with real text', () => {
    expect(TUTORIAL).toHaveLength(6);
    for (const s of TUTORIAL) {
      expect(s.title.length).toBeGreaterThan(0);
      expect(s.body.length).toBeGreaterThan(0);
      expect(s.title.startsWith('tut.')).toBe(false);
      expect(s.body.startsWith('tut.')).toBe(false);
    }
  });
});
