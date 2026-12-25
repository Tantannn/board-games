import { describe, expect, it } from 'vitest';
import { TUTORIAL } from '../tutorial';

describe('embergate tutorial', () => {
  it('has 7 slides with real text', () => {
    expect(TUTORIAL).toHaveLength(7);
    for (const slide of TUTORIAL) {
      expect(slide.title.length).toBeGreaterThan(0);
      expect(slide.body.length).toBeGreaterThan(0);
      expect(slide.title.startsWith('tut.')).toBe(false);
      expect(slide.body.startsWith('tut.')).toBe(false);
    }
  });
});
