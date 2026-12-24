import { describe, expect, it } from 'vitest';
import { TUTORIAL } from '../tutorial';

describe('crown and dagger tutorial', () => {
  it('has 6 slides with real text', () => {
    expect(TUTORIAL).toHaveLength(6);
    for (const slide of TUTORIAL) {
      expect(slide.title.length).toBeGreaterThan(0);
      expect(slide.body.length).toBeGreaterThan(0);
      expect(slide.title.startsWith('tut.')).toBe(false);
      expect(slide.body.startsWith('tut.')).toBe(false);
    }
  });
});
