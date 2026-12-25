import { INVALID_MOVE } from 'boardgame.io/core';
import { describe, expect, it } from 'vitest';
import type { TileId } from '../constants';
import { endSeason } from '../flow/flow';
import { auctionMoves } from '../moves/auctionMoves';
import { turnMoves } from '../moves/turnMoves';
import type { CaravanState } from '../types';

const makeG = (over: Partial<CaravanState> = {}): CaravanState => ({
  season: 1, trackSize: 6, bells: 3, bag: ['silk', 'silk'], market: [], center: 1,
  seals: { 0: { up: [2, 5], down: [] }, 1: { up: [3, 4], down: [] } },
  tableau: { 0: [], 1: [] }, score: { 0: 10, 1: 10 },
  stage: { kind: 'turn', actor: '0' }, reports: [], log: [], ...over,
});
const ctx = { playOrder: ['0', '1'] };
// serverMove wraps the move; call it directly with a minimal context.
type Loose = { move: (c: never, ...a: unknown[]) => unknown };
const call = (m: unknown, G: CaravanState, playerID: string, ...args: unknown[]) =>
  (m as Loose).move({ G, ctx, playerID } as never, ...args);

describe('Brokers', () => {
  const market: TileId[] = ['patron', 'rivalIntrigue', 'broker', 'gold'];

  it('spend several Brokers, one tile each, and the turn passes', () => {
    const G = makeG({ market: [...market], tableau: { 0: ['broker', 'broker'], 1: [] } });
    call(turnMoves.useBroker, G, '0', [0, 3]);
    expect(G.tableau['0']).toEqual(['patron', 'gold']);
    expect(G.market).toEqual(['rivalIntrigue', 'broker']);
    expect(G.stage).toEqual({ kind: 'turn', actor: '1' });
  });

  it.each([[1], [2], [[0, 1]]])('refuses Setbacks, Brokers and too many tiles (%j)', (pick) => {
    const G = makeG({ market: [...market], tableau: { 0: ['broker'], 1: [] } });
    const idx = Array.isArray(pick) ? pick : [pick];
    expect(call(turnMoves.useBroker, G, '0', idx)).toBe(INVALID_MOVE);
    expect(G.tableau['0']).toEqual(['broker']);
  });
});

describe('Draw', () => {
  it('is the whole turn: the next player acts', () => {
    const G = makeG();
    call(turnMoves.draw, G, '0');
    expect(G.market).toEqual(['silk']);
    expect(G.stage).toEqual({ kind: 'turn', actor: '1' });
    expect(call(turnMoves.draw, G, '0')).toBe(INVALID_MOVE);
  });
});

describe('Ring the bell', () => {
  it('is allowed on an empty Market Row, and the ringer is then forced to bid', () => {
    const G = makeG();
    call(turnMoves.ringBell, G, '0');
    expect(G.stage.kind).toBe('auction');
    call(auctionMoves.pass, G, '1');
    expect(call(auctionMoves.pass, G, '0')).toBe(INVALID_MOVE);
    call(auctionMoves.bid, G, '0', 2);
    expect(G.center).toBe(2);
    expect(G.seals['0']?.down).toEqual([1]);
  });
});

describe('Season end', () => {
  it('removes Bells and leftover tiles for good, never refilling the bag', () => {
    const G = makeG({ market: ['gold'], bells: 6 });
    endSeason(G, ['0', '1']);
    expect(G.bag).toEqual(['silk', 'silk']);
    expect(G.market).toEqual([]);
    expect(G.bells).toBe(0);
    expect(G.season).toBe(2);
  });

  it('floors only the cumulative score, using the net Season total', () => {
    // a: no craft = -5, fewest patrons -2 (b has one) => net -7 from 3 => 0. b: -5 craft + 5 patron => 0 net.
    const G = makeG({ score: { 0: 3, 1: 10 }, tableau: { 0: [], 1: ['patron'] } });
    endSeason(G, ['0', '1']);
    expect(G.score['0']).toBe(0);
    expect(G.score['1']).toBe(10);
  });
});
