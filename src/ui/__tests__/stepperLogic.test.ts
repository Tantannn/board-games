import { describe, expect, it } from 'vitest';
import { clampStep } from '../controls/stepperLogic';

describe('clampStep', () => {
  it.each([
    [5, 0, 10, 5],
    [-3, 0, 10, 0],
    [12, 0, 10, 10],
    [Number.NaN, 2, 10, 2],
    [4.6, 0, 10, 5],
    [7, 3, 1, 3],
  ])('clampStep(%d, %d, %d) = %d', (n, min, max, out) => expect(clampStep(n, min, max)).toBe(out));
});
