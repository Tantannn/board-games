import { describe, expect, it } from 'vitest';
import { resolveConflicts } from '../flow/conflict';
import { advance, resolveTurn } from '../flow/turnFlow';
import { quoteFor } from '../rules/quoteLogic';
import type { MegaState } from '../types';

const identity = <T,>(xs: T[]): T[] => [...xs];

const base = (over: Partial<MegaState> = {}): MegaState => ({
  epoch: 1, turn: 1, seats: ['0', '1', '2'], side: 'A',
  board: { 0: 7, 1: 1, 2: 2 },
  credits: { 0: 3, 1: 3, 2: 3 },
  city: { 0: [], 1: [], 2: [] }, stages: { 0: 0, 1: 0, 2: 0 }, tucked: { 0: [], 1: [], 2: [] },
  hands: { 0: [], 1: [], 2: [] }, choices: { 0: null, 1: null, 2: null }, discard: [],
  victory: { 0: [], 1: [], 2: [] }, attrition: { 0: 0, 1: 0, 2: 0 }, freeUsed: { 0: false, 1: false, 2: false },
  reviving: [], phase: 'play', log: [], ...over,
});

describe('conflict', () => {
  it('awards Victory to the higher Fleet and Attrition to the lower, per neighbor', () => {
    // 0 has 2 Fleet, 1 has 1 Fleet, 2 has none.
    const G = base({ city: { 0: ['E1-22~0', 'E1-23~0'], 1: ['E1-24~0'], 2: [] } });
    resolveConflicts(G);
    expect(G.victory['0']).toEqual([1, 1]);
    expect(G.attrition['0']).toBe(0);
    expect(G.victory['1']).toEqual([1]);
    expect(G.attrition['1']).toBe(1);
    expect(G.attrition['2']).toBe(2);
  });

  it('ties give nothing', () => {
    const G = base();
    resolveConflicts(G);
    expect(G.victory['0']).toEqual([]);
    expect(G.attrition['0']).toBe(0);
  });
});

describe('turns', () => {
  it('passes hands left in Epoch I and right in Epoch II', () => {
    const hands = { 0: ['a'], 1: ['b'], 2: ['c'] };
    const G1 = base({ turn: 1, hands: { ...hands } });
    advance(G1, identity);
    expect(G1.hands).toEqual({ 1: ['a'], 2: ['b'], 0: ['c'] });
    const G2 = base({ epoch: 2, turn: 1, hands: { ...hands } });
    advance(G2, identity);
    expect(G2.hands).toEqual({ 2: ['a'], 0: ['b'], 1: ['c'] });
  });

  it('lets a Bio-Dome side B owner play the 7th card; the rest is discarded', () => {
    const G = base({ side: 'B', turn: 6, hands: { 0: ['E1-01~0'], 1: ['E1-02~0'], 2: ['E1-03~0'] }, stages: { 0: 0, 1: 0, 2: 0 }, board: { 0: 4, 1: 1, 2: 2 } });
    G.stages['0'] = 2;
    advance(G, identity);
    expect(G.turn).toBe(7);
    expect(G.discard).toEqual(['E1-02~0', 'E1-03~0']);
    expect(G.hands['0']).toEqual(['E1-01~0']); // their own card, not a neighbor's
  });

  it('starts the next Epoch after turn 6 when nobody has a 7th card', () => {
    const G = base({ turn: 6, hands: { 0: ['E1-01~0'], 1: ['E1-02~0'], 2: ['E1-03~0'] } });
    advance(G, identity);
    expect(G.epoch).toBe(2);
    expect(G.turn).toBe(1);
    expect(G.hands['0']).toHaveLength(7);
    expect(G.discard).toHaveLength(3);
  });

  it('ends the game after Epoch III', () => {
    const G = base({ epoch: 3, turn: 6, hands: { 0: ['E1-01~0'], 1: ['E1-02~0'], 2: ['E1-03~0'] } });
    advance(G, identity);
    expect(G.phase).toBe('over');
  });
});

describe('special stages', () => {
  it('waits for a Chrono-Vault revival before the next turn', () => {
    const G = base({ board: { 0: 6, 1: 1, 2: 2 }, hands: { 0: ['E1-01~0'], 1: ['E1-02~0'], 2: ['E1-03~0'] }, discard: ['E1-05~0'] });
    G.stages['0'] = 1; // next: stage 2 (revive), costs 3 Plasma
    G.city['0'] = ['E1-04~0', 'E2-04~0'];
    expect(quoteFor(G, '0', 'E1-01~0', 'stage')).toMatchObject({ ok: true });
    G.choices['0'] = { card: 'E1-01~0', action: 'stage', pay: [0, 0], fee: 0 };
    G.choices['1'] = { card: 'E1-02~0', action: 'scrap', pay: [0, 0], fee: 0 };
    G.choices['2'] = { card: 'E1-03~0', action: 'scrap', pay: [0, 0], fee: 0 };
    resolveTurn(G, identity);
    expect(G.reviving).toEqual(['0']);
    expect(G.turn).toBe(1);
  });

  it('free build once per Epoch needs the Citadel stage', () => {
    const G = base({ board: { 0: 5, 1: 1, 2: 2 } });
    expect(quoteFor(G, '0', 'E1-01~0', 'free')).toEqual({ ok: false, reason: 'noFree' });
    G.stages['0'] = 2;
    expect(quoteFor(G, '0', 'E2-01~0', 'free')).toMatchObject({ ok: true });
    G.freeUsed['0'] = true;
    expect(quoteFor(G, '0', 'E2-01~0', 'free')).toEqual({ ok: false, reason: 'noFree' });
  });

  it('building a stage tucks the card and pays stage Credits', () => {
    const G = base({ board: { 0: 3, 1: 1, 2: 2 }, side: 'A', hands: { 0: ['E1-01~0'], 1: ['E1-02~0'], 2: ['E1-03~0'] } });
    G.stages['0'] = 1;
    G.city['0'] = ['E1-01~1', 'E1-01~2'];
    G.choices['0'] = { card: 'E1-01~0', action: 'stage', pay: [0, 0], fee: 0 };
    G.choices['1'] = { card: 'E1-02~0', action: 'scrap', pay: [0, 0], fee: 0 };
    G.choices['2'] = { card: 'E1-03~0', action: 'scrap', pay: [0, 0], fee: 0 };
    resolveTurn(G, identity);
    expect(G.stages['0']).toBe(2);
    expect(G.tucked['0']).toEqual(['E1-01~0']);
    expect(G.credits['0']).toBe(12); // Temple of the Singularity A stage 2: 9 Credits
  });
});
