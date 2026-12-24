import { describe, expect, it } from 'vitest';
import { TUTORIAL } from '../tutorial';

describe('sealed letters tutorial', () => {
  it('has 6 slides with real text', () => {
    expect(TUTORIAL).toHaveLength(6);
    for (const slide of TUTORIAL) {
      for (const text of [slide.title, slide.body]) {
        expect(text.length).toBeGreaterThan(0);
        expect(text.startsWith('tut.')).toBe(false);
      }
    }
  });
});
