import { describe, expect, it } from 'vitest';
import { TUTORIAL } from '../tutorial';

describe('tutorial', () => {
  it('has 6 slides', () => {
    expect(TUTORIAL).toHaveLength(6);
  });

  it('has real text, never a raw key', () => {
    for (const slide of TUTORIAL) {
      for (const text of [slide.title, slide.body]) {
        expect(text.length).toBeGreaterThan(0);
        expect(text.startsWith('tut.')).toBe(false);
      }
    }
  });
});
