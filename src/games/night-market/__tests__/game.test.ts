import { afterEach, describe, expect, it } from 'vitest';
import { Client } from 'boardgame.io/client';
import { Local } from 'boardgame.io/multiplayer';
import { NightMarket } from '../game';
import { NIGHTS, START_COINS, scheduleFor } from '../constants';
import type { NightMarketMoves, NightMarketView, VendorType } from '../types';

type TestClient = ReturnType<typeof Client>;
let running: TestClient[] = [];
afterEach(() => {
  running.forEach((c) => c.stop());
  running = [];
});

// boardgame.io types moves loosely; the shape is fixed by game.ts.
const movesOf = (c: TestClient) => c.moves as unknown as NightMarketMoves;
const viewOf = (c: TestClient | undefined) => c?.getState()?.G as unknown as NightMarketView;

let matchSeq = 0;
const setup = (players = 3) => {
  const multiplayer = Local();
  const matchID = `m${matchSeq++}`;
  const ids = Array.from({ length: players }, (_, i) => String(i));
  const clients = ids.map((playerID) => Client({ game: NightMarket, numPlayers: players, multiplayer, playerID, matchID }));
  clients.forEach((c) => c.start());
  running = clients;
  const view = (i = 0) => viewOf(clients[i]);
  const mv = (i: number): NightMarketMoves => {
    const c = clients[i];
    if (!c) throw new Error(`no client ${i}`);
    return movesOf(c);
  };
  /** Everyone keeps the first deeds they were dealt. */
  const keepAll = () => clients.forEach((c) => movesOf(c).keepPlots(viewOf(c).myDealt.slice(0, viewOf(c).keepCount)));
  /** Drawers take their tiles in turn; the last draw flips everything. */
  const drawAll = () => {
    for (let guard = 0; guard < players && view().stage === 'draw'; guard++) mv(Number(view().drawOrder[view().drawing])).drawTiles();
  };
  const claimAll = () => {
    keepAll();
    drawAll();
  };
  const readyAll = () => clients.forEach((c) => movesOf(c).setReady(true));
  /** Whoever's turn it is finishes building. */
  const buildAll = () => {
    for (let guard = 0; guard < players && view().stage === 'place'; guard++) {
      const who = view().placeOrder[view().placing];
      mv(Number(who)).finishPlacing();
    }
  };
  const playNight = () => {
    claimAll();
    readyAll();
    buildAll();
  };
  const ownedEmptyPlot = (pid: string) => view().stalls.findIndex((s) => s.owner === pid && s.vendor === null);
  return { clients, view, mv, keepAll, drawAll, claimAll, readyAll, buildAll, playNight, ownedEmptyPlot };
};

describe('NightMarket claim phase', () => {
  it('starts in claim: each player holds the dealt deeds, nobody owns plots yet', () => {
    const { view } = setup();
    const sched = scheduleFor(3, 1);
    expect(view().stage).toBe('claim');
    expect(view().myDealt).toHaveLength(sched.deal);
    expect(view().keepCount).toBe(sched.keep);
    expect(view().stalls.every((s) => s.owner === null)).toBe(true);
  });

  it("hides other players' deeds, coins and the plot deck", () => {
    const { view } = setup();
    const G = view(1);
    expect(G.players['1']?.coins).toBe(START_COINS);
    expect(G.players['0']?.coins).toBeNull();
    expect(JSON.stringify(G)).not.toContain('"plotDeck"');
  });

  it('rejects the wrong number of deeds or deeds not dealt', () => {
    const { mv, view } = setup();
    mv(0).keepPlots(view(0).myDealt.slice(0, 1));
    expect(view(0).myPicks).toBeNull();
    mv(0).keepPlots([9999, 9998, 9997, 9996, 9995]);
    expect(view(0).myPicks).toBeNull();
  });

  it('reveals plots together, then tiles are drawn facedown in turn and flipped together', () => {
    const { clients, view, mv, drawAll } = setup();
    const sched = scheduleFor(3, 1);
    mv(0).keepPlots(view(0).myDealt.slice(0, sched.keep));
    mv(1).keepPlots(view(1).myDealt.slice(0, sched.keep));
    expect(view().stage).toBe('claim');
    expect(view(2).claimed).toContain('0');
    const c2 = clients[2];
    if (!c2) throw new Error('no client');
    movesOf(c2).keepPlots(viewOf(c2).myDealt.slice(0, sched.keep));

    expect(view().stage).toBe('draw');
    expect(view().drawOrder[0]).toBe(view().lead);
    const [first, second] = view().drawOrder;
    mv(Number(second)).drawTiles(); // out of turn
    expect(view().facedownCounts).toEqual({});
    mv(Number(first)).drawTiles();
    expect(view().facedownCounts[first ?? '']).toBe(sched.tiles);
    expect(view().players[first ?? '']?.vendors).toHaveLength(0); // still facedown
    drawAll();
    expect(view().stage).toBe('trade');
    for (const id of ['0', '1', '2']) {
      expect(view().stalls.filter((s) => s.owner === id)).toHaveLength(sched.keep);
      expect(view().players[id]?.vendors).toHaveLength(sched.tiles);
    }
  });
});

describe('NightMarket bag counts', () => {
  it('do not name the facedown tiles', () => {
    const { view, keepAll, mv } = setup();
    keepAll();
    const before = view().bagCounts;
    const drawer = Number(view().drawOrder[view().drawing]);
    mv(drawer).drawTiles();
    expect(view().stage).toBe('draw');
    expect(view().facedownCounts[String(drawer)]).toBeGreaterThan(0);
    expect(view().bagCounts).toEqual(before);
  });
});

describe('NightMarket trading', () => {
  const toTrade = () => {
    const ctx = setup();
    ctx.claimAll();
    return ctx;
  };

  it('runs an accepted trade: plot for coins (secret stash, multiples of 10)', () => {
    const { view, mv } = toTrade();
    const plot = view().stalls.findIndex((s) => s.owner === '0');
    mv(0).proposeTrade('1', { stalls: [plot], vendors: [], coins: 0 }, { stalls: [], vendors: [], coins: 20 });
    const offer = view(1).offers[0];
    expect(offer).toBeDefined();
    mv(1).respondOffer(offer?.id ?? -1, true);
    expect(view().stalls[plot]?.owner).toBe('1');
    expect(view(0).players['0']?.coins).toBe(START_COINS + 20);
    expect(view(1).players['1']?.coins).toBe(START_COINS - 20);
  });

  it('rejects coins that are not multiples of 10', () => {
    const { view, mv } = toTrade();
    mv(0).proposeTrade('1', { stalls: [], vendors: [], coins: 15 }, { stalls: [], vendors: [], coins: 0 });
    expect(view().offers).toHaveLength(0);
  });

  it('only lets the target respond', () => {
    const { view, mv } = toTrade();
    mv(0).proposeTrade('1', { stalls: [], vendors: [], coins: 10 }, { stalls: [], vendors: [], coins: 0 });
    mv(2).respondOffer(view().offers[0]?.id ?? -1, true);
    expect(view().offers).toHaveLength(1);
  });

  it('open offer: first player to accept takes it, rivals cannot', () => {
    const { view, mv } = toTrade();
    const plot = view().stalls.findIndex((s) => s.owner === '0');
    mv(0).proposeTrade(null, { stalls: [plot], vendors: [], coins: 0 }, { stalls: [], vendors: [], coins: 10 });
    mv(0).proposeTrade(null, { stalls: [plot], vendors: [], coins: 0 }, { stalls: [], vendors: [], coins: 20 });
    expect(view(2).offers).toHaveLength(2);
    mv(0).proposeTrade(null, { stalls: [], vendors: [], coins: 0 }, { stalls: [plot], vendors: [], coins: 10 });
    expect(view().offers).toHaveLength(2); // only coins may be asked of the table
    mv(0).respondOffer(view().offers[0]?.id ?? -1, true); // seller cannot accept own offer
    expect(view().offers).toHaveLength(2);

    mv(1).respondOffer(view().offers[1]?.id ?? -1, true);
    expect(view().stalls[plot]?.owner).toBe('1');
    expect(view(1).players['1']?.coins).toBe(START_COINS - 20);
    expect(view().offers).toHaveLength(0); // rival offer for the same plot is void
  });

  it('group deal: three players, all transfers happen only after everyone accepts', () => {
    const { view, mv } = toTrade();
    const plot = view().stalls.findIndex((s) => s.owner === '0');
    const bundle = (stalls: number[], coins: number) => ({ stalls, vendors: [], coins });
    // 0 gives a plot to 1, 1 pays 10 to 2, 2 pays 10 to 0
    mv(0).proposeDeal([
      { from: '0', to: '1', give: bundle([plot], 0) },
      { from: '1', to: '2', give: bundle([], 10) },
      { from: '2', to: '0', give: bundle([], 10) },
    ]);
    const id = view().deals[0]?.id ?? -1;
    mv(1).respondDeal(id, true);
    expect(view().stalls[plot]?.owner).toBe('0'); // still waiting on player 2
    mv(2).respondDeal(id, true);
    expect(view().stalls[plot]?.owner).toBe('1');
    expect(view(0).players['0']?.coins).toBe(START_COINS + 10);
    expect(view(2).players['2']?.coins).toBe(START_COINS);
    expect(view().deals).toHaveLength(0);
  });

  it('group deal: a decline kills it, and a deal I am not in cannot be answered', () => {
    const { view, mv } = toTrade();
    mv(0).proposeDeal([
      { from: '0', to: '1', give: { stalls: [], vendors: [], coins: 10 } },
      { from: '1', to: '0', give: { stalls: [], vendors: [], coins: 10 } },
    ]);
    const id = view().deals[0]?.id ?? -1;
    mv(2).respondDeal(id, true);
    expect(view().deals).toHaveLength(1);
    mv(1).respondDeal(id, false);
    expect(view().deals).toHaveLength(0);
  });

  it('asking for more coins than a player has looks like any other offer, but cannot be accepted', () => {
    const { view, mv } = toTrade();
    const none = { stalls: [], vendors: [], coins: 0 };
    mv(0).proposeTrade('1', { ...none, coins: 10 }, { ...none, coins: 9990 });
    expect(view().offers).toHaveLength(1);
    mv(0).proposeDeal([
      { from: '0', to: '1', give: { ...none, coins: 10 } },
      { from: '1', to: '0', give: { ...none, coins: 9990 } },
    ]);
    const id = view().deals[0]?.id ?? -1;
    mv(1).respondDeal(id, true);
    expect(view().deals[0]?.accepted).toEqual(['0']);
    expect(view(1).players['1']?.coins).toBe(START_COINS);
  });

  it('rejects claim moves outside the claim phase', () => {
    const { view, mv } = toTrade();
    mv(0).keepPlots([0]);
    expect(view().stage).toBe('trade');
  });
});

describe('NightMarket building', () => {
  const toPlace = () => {
    const ctx = setup();
    ctx.claimAll();
    ctx.readyAll();
    return ctx;
  };

  it('moves trade → place when everyone is ready; Lead Merchant builds first', () => {
    const { view } = toPlace();
    expect(view().stage).toBe('place');
    expect(view().placeOrder[0]).toBe(view().lead);
  });

  it('only the current builder can place, and placing is permanent', () => {
    const { view, mv, ownedEmptyPlot } = toPlace();
    const first = view().lead;
    const other = ['0', '1', '2'].find((p) => p !== first) ?? '0';
    const vendor = view(Number(first)).players[first]?.vendors[0] as VendorType;
    const plot = ownedEmptyPlot(first);
    const otherPlot = ownedEmptyPlot(other);
    const otherVendor = view(Number(other)).players[other]?.vendors[0] as VendorType;

    mv(Number(other)).placeVendor(otherPlot, otherVendor);
    expect(view().stalls[otherPlot]?.vendor).toBeNull();

    mv(Number(first)).placeVendor(plot, vendor);
    expect(view().stalls[plot]?.vendor).toBe(vendor);
    expect(Object.keys(mv(Number(first))).includes('takeBackVendor')).toBe(false);
  });

  it('pays earnings after the last builder and starts the next night with a new Lead Merchant', () => {
    const { view, mv, buildAll, ownedEmptyPlot } = toPlace();
    const first = view().lead;
    const vendor = view(Number(first)).players[first]?.vendors[0] as VendorType;
    mv(Number(first)).placeVendor(ownedEmptyPlot(first), vendor);
    buildAll();

    expect(view().night).toBe(2);
    expect(view().stage).toBe('claim');
    expect(view().lead).not.toBe(first);
    // One lone tile = incomplete chain of 1 = 10 coins.
    expect(view(Number(first)).players[first]?.coins).toBe(START_COINS + 10);
  });

  it('ends after the last night with a winner and revealed coins', () => {
    const { clients, view, playNight } = setup();
    for (let n = 0; n < NIGHTS; n++) playNight();
    expect(clients[0]?.getState()?.ctx.gameover).toHaveProperty('winners');
    expect(view().players['1']?.coins).toBe(START_COINS);
  });
});

describe('NightMarket move validation', () => {
  it('rejects malformed payloads from a client', () => {
    const { clients, view } = setup();
    const raw = clients[0]?.moves as unknown as Record<string, (...args: unknown[]) => void>;
    raw.keepPlots?.('all');
    raw.keepPlots?.([1.5]);
    raw.proposeTrade?.('1', { stalls: 'all' }, null);
    raw.placeVendor?.('0', 'boba');
    expect(view().offers).toHaveLength(0);
    expect(view().myPicks).toBeNull();
  });
});

describe('NightMarket quit', () => {
  it('removes the quitter from waiting and ends the claim phase if they were the last one', () => {
    const { clients, view, mv } = setup();
    const sched = scheduleFor(3, 1);
    mv(0).keepPlots(view(0).myDealt.slice(0, sched.keep));
    mv(1).keepPlots(view(1).myDealt.slice(0, sched.keep));
    mv(2).quit();
    expect(view().left).toEqual(['2']);
    expect(view().stage).toBe('draw');
    expect(clients[0]?.getState()?.ctx.gameover).toBeUndefined();
  });

  it('skips a drawer who quits mid-draw and still flips when the rest are done', () => {
    const { view, mv, keepAll } = setup();
    keepAll();
    const [first, second, third] = view().drawOrder;
    mv(Number(first)).drawTiles();
    mv(Number(second)).quit();
    expect(view().drawOrder[view().drawing]).toBe(third);
    mv(Number(third)).drawTiles();
    expect(view().stage).toBe('trade');
    expect(view().players[second ?? '']?.vendors).toHaveLength(0);
  });

  it('drops their offers and advances trade if only they were pending', () => {
    const { view, mv, claimAll } = setup();
    claimAll();
    mv(0).proposeTrade('2', { stalls: [], vendors: [], coins: 10 }, { stalls: [], vendors: [], coins: 0 });
    expect(view().offers).toHaveLength(1);
    mv(0).setReady(true);
    mv(1).setReady(true);
    mv(2).quit();
    expect(view().offers).toHaveLength(0);
    expect(view().stage).toBe('place');
  });

  it('skips the builder who quits during place', () => {
    const { view, mv, claimAll, readyAll } = setup();
    claimAll();
    readyAll();
    const builder = view().placeOrder[view().placing] ?? '0';
    mv(Number(builder)).quit();
    expect(view().placeOrder[view().placing]).not.toBe(builder);
  });

  it('ignores moves from a player who quit', () => {
    const { view, mv, claimAll } = setup();
    claimAll();
    mv(1).quit();
    mv(1).setReady(true);
    expect(view().ready).toEqual([]);
  });

  it('ends the game when everyone has quit, and a quitter cannot win', () => {
    const { clients, mv } = setup();
    mv(0).quit();
    mv(1).quit();
    const gameover = () => clients[2]?.getState()?.ctx.gameover as { winners: string[] } | undefined;
    expect(gameover()).toBeUndefined();
    mv(2).quit();
    expect(gameover()?.winners).toEqual([]);
  });
});
