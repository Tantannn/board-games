import { describe, expect, it } from 'vitest';
import { buildDeck, cardOf } from '../rules/cardLogic';
import { quoteFor, tradePlans } from '../rules/quoteLogic';
import { pickWinners, scoreOf } from '../rules/scoreLogic';
import type { MegaState, ScoreSheet } from '../types';

const identity = <T,>(xs: T[]): T[] => [...xs];

const table = (over: Partial<MegaState> = {}): MegaState => ({
  epoch: 1, turn: 1, seats: ['0', '1', '2'], side: 'A',
  board: { 0: 7, 1: 1, 2: 2 }, // Giza (Titanium), Helios (Plasma), Aether Spire (Optics)
  credits: { 0: 3, 1: 3, 2: 3 },
  city: { 0: [], 1: [], 2: [] }, stages: { 0: 0, 1: 0, 2: 0 }, tucked: { 0: [], 1: [], 2: [] },
  hands: { 0: [], 1: [], 2: [] }, choices: { 0: null, 1: null, 2: null }, discard: [],
  victory: { 0: [], 1: [], 2: [] }, attrition: { 0: 0, 1: 0, 2: 0 }, freeUsed: { 0: false, 1: false, 2: false },
  reviving: [], phase: 'play', log: [], ...over,
});

describe('decks', () => {
  it.each([3, 4, 5, 6, 7])('deals 7 cards per player in every epoch (%i players)', (n) => {
    [1, 2, 3].forEach((e) => expect(buildDeck(e as 1 | 2 | 3, n, identity)).toHaveLength(7 * n));
  });

  it('adds players + 2 Syndicate cards to epoch III only', () => {
    const purple = (e: 1 | 2 | 3) => buildDeck(e, 4, identity).filter((c) => cardOf(c).color === 'purple').length;
    expect([purple(1), purple(2), purple(3)]).toEqual([0, 0, 6]);
  });
});

describe('quotes', () => {
  it('builds free modules and refuses duplicates', () => {
    const t = table();
    expect(quoteFor(t, '0', 'E1-01~0', 'build')).toMatchObject({ ok: true, fee: 0 });
    t.city['0'] = ['E1-01~0'];
    expect(quoteFor(t, '0', 'E1-01~1', 'build')).toEqual({ ok: false, reason: 'duplicate' });
  });

  it('chains a module free from its prerequisite', () => {
    const t = table({ credits: { 0: 0, 1: 0, 2: 0 } });
    // Gravity-Well Conduit costs 3 Titanium but chains from Hydro-Spa Deck.
    expect(quoteFor(t, '0', 'E2-08~0', 'build')).toEqual({ ok: false, reason: 'cannotPay' });
    t.city['0'] = ['E1-15~0'];
    expect(quoteFor(t, '0', 'E2-08~0', 'build')).toMatchObject({ ok: true, plans: [[0, 0]] });
  });

  it('buys missing resources from the cheaper neighbor', () => {
    const t = table();
    // Memorial Spire chain-less Starlight Cathedral needs Carbon + Silicon + Optics; 0 has none but Titanium.
    const cost = { credits: 0, resources: { plasma: 1 } };
    // Neighbor 1 (left of 0) starts with Plasma: 2 Credits.
    expect(tradePlans(t, '0', cost)).toEqual([[2, 0]]);
  });

  it('uses own flexible producers before buying', () => {
    const t = table();
    t.city['0'] = ['E1-10~0']; // Titanium OR Plasma
    expect(tradePlans(t, '0', { credits: 0, resources: { plasma: 1 } })).toEqual([[0, 0]]);
  });

  it('cannot pay what it cannot afford or source', () => {
    const t = table({ credits: { 0: 1, 1: 3, 2: 3 } });
    expect(tradePlans(t, '0', { credits: 0, resources: { nanoweave: 1 } })).toEqual([]);
    expect(quoteFor(t, '0', 'E1-25~0', 'build')).toEqual({ ok: false, reason: 'cannotPay' });
  });

  it('refuses a stage that does not exist', () => {
    const t = table({ stages: { 0: 3, 1: 0, 2: 0 } });
    expect(quoteFor(t, '0', 'E1-01~0', 'stage')).toEqual({ ok: false, reason: 'noStage' });
  });
});

describe('scoring', () => {
  it('scores research squares and complete sets', () => {
    const t = table();
    // Two Astrophysics + one Cybernetics + one Xenobiology: 4 + 1 + 1 + 7.
    t.city['0'] = ['E1-27~0', 'E2-23~0', 'E1-26~0', 'E1-25~0'];
    expect(scoreOf(t, 0, '0').research).toBe(13);
  });

  it('counts treasury, conflict and Syndicate points', () => {
    const t = table();
    t.victory['0'] = [1, 3];
    t.attrition['0'] = 1;
    t.city['0'] = ['E3-G01~0']; // 1 per Brown card of the neighbors
    t.city['1'] = ['E1-01~0', 'E1-02~0'];
    const s = scoreOf(t, 7, '0');
    expect(s).toMatchObject({ conflict: 3, treasury: 2, syndicate: 2, total: 7 });
  });

  it('breaks ties by Credits, then shares', () => {
    const sheet = (total: number, credits: number): ScoreSheet =>
      ({ conflict: 0, treasury: 0, stages: 0, civic: 0, logistics: 0, syndicate: 0, research: 0, total, credits });
    expect(pickWinners({ a: sheet(10, 3), b: sheet(10, 5), c: sheet(4, 9) })).toEqual(['b']);
    expect(pickWinners({ a: sheet(10, 5), b: sheet(10, 5) })).toEqual(['a', 'b']);
  });
});
