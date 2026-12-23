import { describe, expect, it } from 'vitest';
import { previewBid, previewBroker, previewDiscard } from '../rules/previewLogic';
import { progressOf } from '../rules/progressLogic';
import type { TileId } from '../constants';

const basis = (mine: TileId[], market: TileId[] = [], season = 1) => ({
  tableau: { '0': mine, '1': [] as TileId[] }, score: { '0': 10, '1': 10 }, season, market, center: 1,
});

describe('previewBid', () => {
  it('adds gold points and swaps the seal', () => {
    const p = previewBid(basis([], ['gold', 'gold']), '0', 6);
    expect(p).toMatchObject({ before: 5, after: 11, tilesGained: 2, sealDelta: -5, setbackPending: false });
  });
  it('applies a fixed setback and flags a chosen one', () => {
    const auto = previewBid(basis(['gold'], ['camel', 'sandstorm']), '0', 2);
    expect(auto.setbackPending).toBe(false);
    expect(auto.tilesGained).toBe(1);
    const choose = previewBid(basis(['silk', 'porcelain', 'spices'], ['banditRaid']), '0', 2);
    expect(choose.setbackPending).toBe(true);
  });
});

describe('previewBroker', () => {
  it('trades a broker for a tile', () => {
    const p = previewBroker(basis(['broker'], ['gold']), '0', [0]);
    expect(p).toMatchObject({ before: 7, after: 8 });
  });
  it('rejects invalid picks', () => {
    expect(previewBroker(basis(['broker'], ['sandstorm']), '0', [0])).toBeNull();
    expect(previewBroker(basis([], ['gold']), '0', [0])).toBeNull();
  });
});

describe('previewDiscard', () => {
  it('shows the loss', () => {
    const p = previewDiscard(basis(['gold', 'gold']), '0', ['gold']);
    expect(p.before - p.after).toBe(3);
  });
});

describe('progressOf', () => {
  it('counts bells and seasons', () => {
    expect(progressOf(1, 3, 8)).toEqual({ bellsLeft: 5, seasonsAfter: 2 });
    expect(progressOf(3, 8, 8)).toEqual({ bellsLeft: 0, seasonsAfter: 0 });
  });
});
