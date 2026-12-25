import { describe, expect, it } from 'vitest';
import { STEP_SEC, type Role, type WakeRole } from '../constants';
import { advance, startNight, type Rng } from '../flow/flow';
import { applyAction, powerOf } from '../rules/nightLogic';
import type { LightState } from '../types';
import { toView } from '../view';

const rng: Rng = { Die: () => 1, Shuffle: (xs) => xs };

const table = (dealt: Role[], tide: Role[] = ['islander', 'islander', 'islander']): LightState => {
  const order = dealt.map((_, i) => String(i));
  const cards = Object.fromEntries(dealt.map((r, i) => [String(i), r]));
  return {
    order, deck: [...dealt, ...tide], dealt: cards, cards: { ...cards }, tide: [...tide], echoRole: null,
    notes: Object.fromEntries(order.map((id) => [id, []])), dayMinutes: 5, stage: { kind: 'peek', ready: [], endsAt: null }, log: [],
  };
};

const goTo = (G: LightState, role: WakeRole): void => {
  if (G.stage.kind === 'peek') startNight(G, rng, 0);
  while (G.stage.kind === 'night' && G.stage.steps[G.stage.step] !== role) advance(G, rng, 0);
  expect(G.stage.kind).toBe('night');
};

describe('night', () => {
  it('a role whose card lies in the tide still gets a step of random length', () => {
    const G = table(['islander', 'wrecker', 'fogcaller'], ['lamplighter', 'beachcomber', 'wrecker']);
    startNight(G, { ...rng, Die: (n) => n }, 0);
    expect(G.stage).toMatchObject({ steps: ['wrecker', 'lamplighter', 'beachcomber', 'fogcaller'], endsAt: STEP_SEC.wrecker[1] * 1000 });
    goTo(G, 'lamplighter');
    expect(G.order.map((id) => powerOf(G, id))).toEqual([null, null, null]);
    expect(G.stage).toMatchObject({ endsAt: STEP_SEC.lamplighter[0] * 1000 });
  });

  it('only a lone Wrecker may look at the tide', () => {
    const pair = table(['wrecker', 'wrecker', 'islander']);
    goTo(pair, 'wrecker');
    expect(powerOf(pair, '0')).toBeNull();
    expect(pair.notes['0']).toEqual([{ kind: 'pack', players: ['1'] }]);
    const lone = table(['wrecker', 'islander', 'islander'], ['captain', 'wrecker', 'islander']);
    goTo(lone, 'wrecker');
    expect(applyAction(lone, '0', { kind: 'lookTide', slots: [0, 1] })).toBe(false);
    expect(applyAction(lone, '0', { kind: 'lookTide', slots: [0] })).toBe(true);
    expect(lone.notes['0']).toContainEqual({ kind: 'sawTide', slot: 0, role: 'captain' });
    expect(applyAction(lone, '0', { kind: 'lookTide', slots: [1] })).toBe(false);
  });

  it('swaps in order: Beachcomber, Fogcaller, Drifter, then the Watchkeeper looks', () => {
    const G = table(['beachcomber', 'fogcaller', 'drifter', 'watchkeeper'], ['wrecker', 'wrecker', 'lamplighter']);
    goTo(G, 'beachcomber');
    expect(applyAction(G, '0', { kind: 'steal', player: '3' })).toBe(true);
    expect(G.notes['0']).toEqual([{ kind: 'stole', player: '3', role: 'watchkeeper' }]);
    goTo(G, 'fogcaller');
    expect(applyAction(G, '1', { kind: 'fog', a: '1', b: '3' })).toBe(false);
    expect(applyAction(G, '1', { kind: 'fog', a: '2', b: '3' })).toBe(true);
    goTo(G, 'drifter');
    expect(applyAction(G, '2', { kind: 'drift', slot: 1 })).toBe(true);
    goTo(G, 'watchkeeper');
    expect(G.cards).toEqual({ 0: 'watchkeeper', 1: 'fogcaller', 2: 'wrecker', 3: 'drifter' });
    expect(G.tide).toEqual(['wrecker', 'beachcomber', 'lamplighter']);
    // The robbed Watchkeeper still wakes; the new holder of that card does not.
    expect(G.notes['3']).toEqual([{ kind: 'ownCard', role: 'drifter' }]);
    expect(G.notes['0']).toHaveLength(1);
  });

  it('an Echo uses a copied power at once and is not asked again later', () => {
    const G = table(['echo', 'beachcomber', 'islander']);
    goTo(G, 'echo');
    expect(applyAction(G, '0', { kind: 'copy', player: '1' })).toBe(true);
    expect(powerOf(G, '0')).toBe('steal');
    expect(applyAction(G, '0', { kind: 'steal', player: '2' })).toBe(true);
    goTo(G, 'beachcomber');
    expect([powerOf(G, '0'), powerOf(G, '1')]).toEqual([null, 'steal']);
  });

  it('an Echo that copied a Wrecker wakes with the pack', () => {
    const G = table(['echo', 'wrecker', 'smuggler']);
    goTo(G, 'echo');
    applyAction(G, '0', { kind: 'copy', player: '1' });
    goTo(G, 'smuggler');
    expect(G.notes['1']).toEqual([{ kind: 'pack', players: ['0'] }]);
    expect(G.notes['2']).toEqual([{ kind: 'wreckers', players: ['0', '1'] }]);
  });

  it('out of time: Echo and Drifter get a random pick, optional powers are skipped', () => {
    const G = table(['echo', 'drifter', 'fogcaller']);
    startNight(G, rng, 0);
    while (G.stage.kind === 'night') advance(G, rng, 0);
    expect(G.echoRole).toBe('drifter');
    expect(G.notes['0']?.map((n) => n.kind)).toEqual(['copied', 'drifted']);
    expect(G.notes['1']?.map((n) => n.kind)).toEqual(['drifted']);
    expect(G.notes['2']).toEqual([]);
    expect(G.stage).toMatchObject({ kind: 'day', endsAt: 5 * 60_000 });
  });

  it('the view tells a seat only its own card, notes and power', () => {
    const G = table(['lamplighter', 'wrecker', 'fogcaller'], ['captain', 'wrecker', 'islander']);
    goTo(G, 'lamplighter');
    applyAction(G, '0', { kind: 'lookPlayer', player: '1' });
    const other = toView(G, '2');
    expect(Object.keys(other).sort()).toEqual(['dayMinutes', 'deck', 'log', 'myDealt', 'myNotes', 'order', 'reveal', 'stage']);
    expect(other).toMatchObject({ myDealt: 'fogcaller', myNotes: [], reveal: null });
    expect(Object.keys(other.stage).sort()).toEqual(['endsAt', 'kind', 'power', 'step', 'steps']);
    expect(toView(G, null)).toMatchObject({ myDealt: null, myNotes: [], reveal: null });
  });
});
