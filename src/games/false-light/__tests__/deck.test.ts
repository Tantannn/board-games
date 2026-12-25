import { describe, expect, it } from 'vitest';
import { EXTRA_ROLES, type Role } from '../constants';
import { buildDeck, DEFAULT_SETUP, parseSetup } from '../setup/setupLogic';

const count = (deck: readonly Role[], role: Role) => deck.filter((r) => r === role).length;

describe('deck', () => {
  it.each([3, 4, 5, 6, 7, 8, 9, 10])('%i players: players + 3 cards, core always in', (n) => {
    for (const deckKind of ['recommended', 'custom'] as const) {
      const deck = buildDeck(n, { ...DEFAULT_SETUP, deck: deckKind, extras: EXTRA_ROLES }, EXTRA_ROLES);
      expect(deck).toHaveLength(n + 3);
      expect(count(deck, 'wrecker')).toBe(2);
      for (const r of ['lamplighter', 'beachcomber', 'fogcaller'] as const) expect(count(deck, r)).toBe(1);
      expect([0, 2]).toContain(count(deck, 'bellringer'));
    }
  });

  it('recommended decks for 3-5 players add only Islanders', () => {
    expect([3, 4, 5].map((n) => count(buildDeck(n, DEFAULT_SETUP, EXTRA_ROLES), 'islander'))).toEqual([1, 2, 3]);
  });

  it('a custom deck for 10 fits every role', () => {
    const deck = buildDeck(10, { ...DEFAULT_SETUP, deck: 'custom', extras: EXTRA_ROLES }, EXTRA_ROLES);
    expect(count(deck, 'islander')).toBe(0);
    expect(count(deck, 'bellringer')).toBe(2);
  });

  it('parses untrusted options', () => {
    expect(parseSetup('junk')).toEqual(DEFAULT_SETUP);
    expect(parseSetup({ deck: 'custom', extras: ['echo', 'wrecker', 7], dayMinutes: 99 }))
      .toEqual({ deck: 'custom', extras: ['echo'], dayMinutes: 10 });
  });
});
