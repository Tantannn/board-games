import { describe, expect, it } from 'vitest';
import { canFlip, nextActive, topDownIndex, totalOnMats } from '../rules/ruleLogic';
import { createGame, fail, flipDisc, startFlip, succeed } from '../flow/flow';
import type { BloomState, Gardener } from '../types';

const rng = { Die: () => 1 };
const gardener = (over: Partial<Gardener>): Gardener => ({ hand: [], stack: [], points: 0, out: false, passed: false, ...over });
const down = (kind: 'bloom' | 'thorn') => ({ kind, up: false });

const game = (gardeners: Record<string, Gardener>): BloomState => ({
  order: Object.keys(gardeners), gardeners, stage: { kind: 'turn', actor: '0' }, log: [],
});

describe('bloom and thorn rules', () => {
  it('counts discs on all mats and finds the next active, unpassed seat', () => {
    const G = game({
      '0': gardener({ stack: [down('bloom'), down('thorn')] }),
      '1': gardener({ stack: [down('bloom')], passed: true }),
      '2': gardener({ out: true }),
      '3': gardener({ stack: [down('bloom')] }),
    });
    expect(totalOnMats(G)).toBe(4);
    expect(nextActive(G, '0', false)).toBe('1');
    expect(nextActive(G, '0', true)).toBe('3');
    expect(nextActive(G, '3', true)).toBe('0');
  });

  it('forces the challenger to clear their own stack first, top down', () => {
    const G = game({
      '0': gardener({ stack: [down('bloom'), down('bloom')] }),
      '1': gardener({ stack: [down('bloom')] }),
    });
    expect(canFlip(G, '0', '1')).toBe(false);
    expect(canFlip(G, '0', '0')).toBe(true);
    expect(topDownIndex(G.gardeners['0'] as Gardener)).toBe(1);
    G.gardeners['0'] = gardener({ stack: [{ kind: 'bloom', up: true }, { kind: 'bloom', up: true }] });
    expect(canFlip(G, '0', '1')).toBe(true);
    expect(canFlip(G, '0', '0')).toBe(false);
  });

  it('scores a point on success and wins on the second', () => {
    const G = game({ '0': gardener({ stack: [down('bloom')] }), '1': gardener({ hand: ['bloom'] }), '2': gardener({ hand: ['bloom'] }) });
    startFlip(G, '0', 1);
    flipDisc(G, '0', '0', 0, rng);
    expect(G.gardeners['0']?.points).toBe(1);
    expect(G.stage.kind).toBe('place');
    expect(G.gardeners['0']?.hand).toEqual(['bloom']);
    succeed(G, '0');
    expect(G.stage).toEqual({ kind: 'over', winner: '0' });
  });

  it("an opponent's thorn costs the challenger a disc; the challenger stays first", () => {
    const G = game({
      '0': gardener({ hand: ['bloom'], stack: [down('bloom')] }),
      '1': gardener({ stack: [down('thorn')] }),
      '2': gardener({ hand: ['bloom'] }),
    });
    startFlip(G, '0', 2);
    flipDisc(G, '0', '0', 0, rng);
    flipDisc(G, '0', '1', 0, rng);
    expect(G.gardeners['0']?.hand).toHaveLength(1);
    expect(G.stage).toMatchObject({ kind: 'place', first: '0' });
  });

  it("elimination by an opponent's thorn hands the first move to its owner", () => {
    const G = game({
      '0': gardener({ stack: [down('bloom')] }),
      '1': gardener({ stack: [down('thorn')] }),
      '2': gardener({ hand: ['bloom'] }),
    });
    startFlip(G, '0', 2);
    flipDisc(G, '0', '0', 0, rng);
    flipDisc(G, '0', '1', 0, rng);
    expect(G.gardeners['0']?.out).toBe(true);
    expect(G.stage).toMatchObject({ kind: 'place', first: '1' });
  });

  it('own thorn: asks which disc to lose, or who starts when it was the last disc', () => {
    const many = game({
      '0': gardener({ hand: ['bloom'], stack: [down('thorn')] }),
      '1': gardener({ hand: ['bloom'] }),
      '2': gardener({ hand: ['bloom'] }),
    });
    startFlip(many, '0', 1);
    flipDisc(many, '0', '0', 0, rng);
    expect(many.stage).toEqual({ kind: 'discard', who: '0' });

    const last = game({
      '0': gardener({ stack: [down('thorn')] }),
      '1': gardener({ hand: ['bloom'] }),
      '2': gardener({ hand: ['bloom'] }),
    });
    startFlip(last, '0', 1);
    fail(last, '0', '0', rng);
    expect(last.gardeners['0']?.out).toBe(true);
    expect(last.stage).toEqual({ kind: 'chooseFirst', who: '0' });
  });

  it('ends the game when one gardener is left', () => {
    const G = game({
      '0': gardener({ stack: [down('bloom')] }),
      '1': gardener({ stack: [down('thorn')] }),
    });
    startFlip(G, '0', 2);
    flipDisc(G, '0', '0', 0, rng);
    flipDisc(G, '0', '1', 0, rng);
    expect(G.stage).toEqual({ kind: 'over', winner: '1' });
  });

  it('deals every gardener 3 blooms and a thorn', () => {
    const G = createGame(['0', '1', '2'], { Die: () => 2 });
    expect(G.gardeners['1']?.hand.filter((d) => d === 'thorn')).toHaveLength(1);
    expect(G.gardeners['1']?.hand).toHaveLength(4);
    expect(G.stage).toMatchObject({ kind: 'place', first: '1' });
  });
});
