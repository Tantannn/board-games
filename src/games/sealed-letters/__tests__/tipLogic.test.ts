import { describe, expect, it } from 'vitest';
import { tipPosition } from '../table/cards/tipLogic';

const view = { width: 800, height: 600 };
const tip = { width: 180, height: 100 };
const card = (left: number, top: number) => ({ left, top, bottom: top + 94, width: 66 });

describe('tipPosition', () => {
  it('sits centred above the card', () => {
    expect(tipPosition(card(400, 300), tip, view)).toEqual({ left: 343, top: 190 });
  });

  it('flips below a card at the top of the window', () => {
    expect(tipPosition(card(400, 20), tip, view).top).toBe(124);
  });

  it('stays inside the left and right edges', () => {
    expect(tipPosition(card(0, 300), tip, view).left).toBe(8);
    expect(tipPosition(card(760, 300), tip, view).left).toBe(612);
  });
});
