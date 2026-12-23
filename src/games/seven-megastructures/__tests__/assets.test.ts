import { describe, expect, it } from 'vitest';
import { CARD_LIST } from '../data/cards';
import { cardSprite } from '../assets/cardArt';

describe('card art', () => {
  it('has an image for every card piece', () => {
    const missing = CARD_LIST.filter((c) => cardSprite(c.id) === null).map((c) => c.id);
    expect(missing).toEqual([]);
  });
});
