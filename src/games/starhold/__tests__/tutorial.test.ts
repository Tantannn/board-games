import { describe, expect, it } from 'vitest';
import { TUTORIAL } from '../tutorial';

describe('TUTORIAL', () => {
  it('has 6 slides', () => {
    expect(TUTORIAL).toHaveLength(6);
  });

  it.each(TUTORIAL.map((s, i) => [i + 1, s] as const))('slide %i has real text', (_n, slide) => {
    for (const text of [slide.title, slide.body]) {
      expect(text.length).toBeGreaterThan(0);
      expect(text.startsWith('tut.')).toBe(false);
    }
  });
});
