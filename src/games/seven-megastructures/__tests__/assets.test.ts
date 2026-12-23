import { describe, expect, it } from 'vitest';
import { CARD_LIST } from '../data/cards';
import { cardSprite, megaSprite } from '../assets/art';

describe('card art', () => {
  it('has a banner for each Megastructure', () => {
    expect([1, 2, 3, 4, 5, 6, 7].filter((n) => megaSprite(n) === null)).toEqual([]);
  });

  it('has an image for every card piece', () => {
    const missing = CARD_LIST.filter((c) => cardSprite(c.id) === null).map((c) => c.id);
    expect(missing).toEqual([]);
  });
});
