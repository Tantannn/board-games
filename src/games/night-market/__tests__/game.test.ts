import { afterEach, describe, expect, it } from 'vitest';
import { Client } from 'boardgame.io/client';
import { Local } from 'boardgame.io/multiplayer';
import { NightMarket } from '../game';
import { NIGHTS, PARTIAL_RATE, START_COINS, VENDORS_PER_NIGHT } from '../constants';
import type { NightMarketMoves, NightMarketState, VendorType } from '../types';

type TestClient = ReturnType<typeof Client>;
let running: TestClient[] = [];
afterEach(() => {
  running.forEach((c) => c.stop());
  running = [];
});

// boardgame.io types moves loosely; the shape is fixed by game.ts.
const movesOf = (c: TestClient) => c.moves as unknown as NightMarketMoves;
const mv = (clients: readonly TestClient[], i: number): NightMarketMoves => {
  const c = clients[i];
  if (!c) throw new Error(`no client ${i}`);
  return movesOf(c);
};

// Three local clients sharing one in-memory match (unique id per test).
let matchSeq = 0;
const setup = () => {
  const multiplayer = Local();
  const matchID = `m${matchSeq++}`;
  const clients = ['0', '1', '2'].map((playerID) =>
    Client({ game: NightMarket, numPlayers: 3, multiplayer, playerID, matchID }),
  );
  clients.forEach((c) => c.start());
  running = clients;
  const state = () => clients[0]?.getState()?.G as NightMarketState;
  const all = (fn: (c: (typeof clients)[number]) => void) => clients.forEach(fn);
  return { clients, state, all };
};

const ownedEmptyStall = (G: NightMarketState, pid: string): number =>
  G.stalls.findIndex((s) => s.owner === pid && s.vendor === null);

describe('NightMarket flow', () => {
  it('deals stalls and vendors to every player on setup', () => {
    const { state } = setup();
    for (const p of Object.values(state().players)) expect(p.vendors).toHaveLength(VENDORS_PER_NIGHT);
    expect(ownedEmptyStall(state(), '2')).toBeGreaterThanOrEqual(0);
    const draw = state().lastDraw['2'];
    expect(draw?.vendors).toHaveLength(VENDORS_PER_NIGHT);
    for (const i of draw?.stalls ?? []) expect(state().stalls[i]?.owner).toBe('2');
  });

  it('runs an accepted trade and swaps the goods', () => {
    const { clients, state } = setup();
    const stall = ownedEmptyStall(state(), '0');
    mv(clients, 0).proposeTrade('1', { stalls: [stall], vendors: [], coins: 0 }, { stalls: [], vendors: [], coins: 200 });
    const offer = state().offers[0];
    expect(offer).toBeDefined();
    mv(clients, 1).respondOffer(offer?.id ?? -1, true);
    expect(state().stalls[stall]?.owner).toBe('1');
    expect(state().players['0']?.coins).toBe(5200);
    expect(state().offers).toHaveLength(0);
  });

  it('only lets the target respond to an offer', () => {
    const { clients, state } = setup();
    mv(clients, 0).proposeTrade('1', { stalls: [], vendors: [], coins: 100 }, { stalls: [], vendors: [], coins: 0 });
    mv(clients, 2).respondOffer(state().offers[0]?.id ?? -1, true);
    expect(state().offers).toHaveLength(1);
  });

  it('moves trade → place → next night when everyone is ready, paying income', () => {
    const { clients, state, all } = setup();
    all((c) => movesOf(c).setReady(true));
    expect(state().stage).toBe('place');

    const G = state();
    const stall = ownedEmptyStall(G, '0');
    const vendor = G.players['0']?.vendors[0] as VendorType;
    mv(clients, 0).placeVendor(stall, vendor);
    expect(state().stalls[stall]?.vendor).toBe(vendor);

    all((c) => movesOf(c).setReady(true));
    expect(state().night).toBe(2);
    expect(state().stage).toBe('trade');
    // One lone vendor = unfinished group of 1 → exactly PARTIAL_RATE; nobody else placed anything.
    expect(state().players['0']?.coins).toBe(START_COINS + PARTIAL_RATE);
    expect(state().players['1']?.coins).toBe(START_COINS);
    expect(state().players['2']?.coins).toBe(START_COINS);
  });

  it('ends after the last night with a winner', () => {
    const { clients, all } = setup();
    for (let n = 0; n < NIGHTS * 2; n++) all((c) => movesOf(c).setReady(true));
    expect(clients[0]?.getState()?.ctx.gameover).toHaveProperty('winners');
  });
});

describe('NightMarket move validation', () => {
  it('rejects malformed trade payloads from a client', () => {
    const { clients, state } = setup();
    const raw = clients[0]?.moves as unknown as Record<string, (...args: unknown[]) => void>;
    raw.proposeTrade?.('1', { stalls: 'all' }, null);
    raw.proposeTrade?.('1', { stalls: [], vendors: ['gold'], coins: 1 }, { stalls: [], vendors: [], coins: 0 });
    raw.placeVendor?.('0', 'tea');
    expect(state().offers).toHaveLength(0);
  });
});

describe('NightMarket take back', () => {
  const toPlace = () => {
    const ctx = setup();
    ctx.all((c) => movesOf(c).setReady(true));
    return ctx;
  };

  it('returns a vendor placed this phase to the hand', () => {
    const { clients, state } = toPlace();
    const stall = ownedEmptyStall(state(), '0');
    const vendor = state().players['0']?.vendors[0] as VendorType;
    const handSize = state().players['0']?.vendors.length;
    mv(clients, 0).placeVendor(stall, vendor);
    mv(clients, 0).takeBackVendor(stall);
    expect(state().stalls[stall]?.vendor).toBeNull();
    expect(state().players['0']?.vendors).toHaveLength(handSize ?? -1);
    expect(state().players['0']?.vendors).toContain(vendor);
  });

  it("cannot take back another player's vendor", () => {
    const { clients, state } = toPlace();
    const stall = ownedEmptyStall(state(), '0');
    const vendor = state().players['0']?.vendors[0] as VendorType;
    mv(clients, 0).placeVendor(stall, vendor);
    mv(clients, 1).takeBackVendor(stall);
    expect(state().stalls[stall]?.vendor).toBe(vendor);
  });

  it('locks vendors once the night is scored', () => {
    const { clients, state, all } = toPlace();
    const stall = ownedEmptyStall(state(), '0');
    const vendor = state().players['0']?.vendors[0] as VendorType;
    mv(clients, 0).placeVendor(stall, vendor);
    all((c) => movesOf(c).setReady(true)); // night 1 scored → trade
    all((c) => movesOf(c).setReady(true)); // → place of night 2
    mv(clients, 0).takeBackVendor(stall);
    expect(state().stalls[stall]?.vendor).toBe(vendor);
    expect(state().placedTonight).toEqual([]);
  });
});

describe('NightMarket quit', () => {
  it('removes the quitter from waiting, offers and future deals', () => {
    const { clients, state } = setup();
    mv(clients, 0).proposeTrade('2', { stalls: [], vendors: [], coins: 100 }, { stalls: [], vendors: [], coins: 0 });
    expect(state().offers).toHaveLength(1);

    mv(clients, 2).quit();
    expect(state().left).toEqual(['2']);
    expect(state().offers).toHaveLength(0);
    expect(state().log.at(-1)).toEqual({ kind: 'left', player: '2' });

    // Only the two remaining players need to be Done.
    mv(clients, 0).setReady(true);
    mv(clients, 1).setReady(true);
    expect(state().stage).toBe('place');

    const handBefore = state().players['2']?.vendors.length;
    mv(clients, 0).setReady(true);
    mv(clients, 1).setReady(true);
    expect(state().night).toBe(2);
    expect(state().players['2']?.vendors).toHaveLength(handBefore ?? -1); // no new deal
    expect(state().lastDraw['0']?.vendors).toHaveLength(VENDORS_PER_NIGHT);
  });

  it('advances immediately if the phase was waiting only on the quitter', () => {
    const { clients, state } = setup();
    mv(clients, 0).setReady(true);
    mv(clients, 1).setReady(true);
    mv(clients, 2).quit();
    expect(state().stage).toBe('place');
  });

  it('ignores moves from a player who quit and blocks offers to them', () => {
    const { clients, state } = setup();
    mv(clients, 1).quit();
    mv(clients, 1).setReady(true);
    expect(state().ready).toEqual([]);
    mv(clients, 0).proposeTrade('1', { stalls: [], vendors: [], coins: 100 }, { stalls: [], vendors: [], coins: 0 });
    expect(state().offers).toHaveLength(0);
  });

  it('ends the game when everyone has quit, and a quitter cannot win', () => {
    const { clients } = setup();
    mv(clients, 0).quit();
    mv(clients, 1).quit();
    const gameover = () => clients[2]?.getState()?.ctx.gameover as { winners: string[] } | undefined;
    expect(gameover()).toBeUndefined();
    mv(clients, 2).quit();
    expect(gameover()?.winners).toEqual([]);
  });
});
