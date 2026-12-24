import type { BloomState, BloomView } from './types';

export const toView = (G: BloomState, playerID: string | null): BloomView => ({
  ...G,
  gardeners: Object.fromEntries(Object.entries(G.gardeners).map(([id, g]) => [id, {
    handCount: g.hand.length,
    hand: id === playerID ? g.hand : [],
    stack: g.stack.map((d) => ({ kind: d.up || id === playerID ? d.kind : null, up: d.up })),
    points: g.points,
    out: g.out,
    passed: g.passed,
  }])),
});
