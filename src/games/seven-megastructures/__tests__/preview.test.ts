import { describe, expect, it } from 'vitest';
import { previewChoice } from '../rules/previewLogic';
import { turnsLeft } from '../rules/progressLogic';
import type { MegaState } from '../types';

const table = (over: Partial<MegaState> = {}): MegaState => ({
  epoch: 1, turn: 1, seats: ['0', '1', '2'], side: 'A',
  board: { 0: 7, 1: 1, 2: 2 },
  credits: { 0: 3, 1: 3, 2: 3 },
  city: { 0: [], 1: [], 2: [] }, stages: { 0: 0, 1: 0, 2: 0 }, tucked: { 0: [], 1: [], 2: [] },
  hands: { 0: [], 1: [], 2: [] }, choices: { 0: null, 1: null, 2: null }, discard: [],
  victory: { 0: [], 1: [], 2: [] }, attrition: { 0: 0, 1: 0, 2: 0 }, freeUsed: { 0: false, 1: false, 2: false },
  reviving: [], phase: 'play', log: [], ...over,
});

describe('previewChoice', () => {
  it('scrap gives 3 credits, which here lifts Treasury from 1 to 2 Prestige', () => {
    const p = previewChoice(table(), '0', 'E1-01~0', 'scrap', 0);
    expect(p).toEqual({ prestige: 1, credits: 3 });
  });

  it('is null when the action is not allowed', () => {
    expect(previewChoice(table(), '0', 'E1-01~0', 'stage', 0)).toBeNull();
  });
});

describe('turnsLeft', () => {
  it('counts the current turn to the end of Epoch III', () => {
    expect(turnsLeft(1, 1, false)).toBe(18);
    expect(turnsLeft(3, 6, false)).toBe(1);
  });

  it('counts the 7th-card turn of every Epoch once that stage is built', () => {
    expect(turnsLeft(3, 7, true)).toBe(1);
    expect(turnsLeft(3, 6, true)).toBe(2);
    expect(turnsLeft(2, 7, true)).toBe(8);
  });
});
