import type { Game } from 'boardgame.io';
import { ActivePlayers, INVALID_MOVE } from 'boardgame.io/core';
import {
  NIGHTS, START_COINS, VENDOR_COPIES, VENDOR_TYPES, VENDORS_PER_NIGHT,
} from './constants';
import { MARKET } from './market/marketLayout';
import { findWinners } from './scoring/rankLogic';
import { nightlyIncome } from './scoring/scoringLogic';
import { parseTimer, phaseDeadline, TIME_UP_SKEW_MS } from './timer/timerLogic';
import { holds, isBundle, isEmptyBundle, isVendorType, transfer } from './trading/tradeLogic';
import type { NightMarketState, VendorType } from './types';

interface RandomApi { Shuffle: <T>(deck: T[]) => T[] }

// Seated players who have not quit.
const activeIds = (G: NightMarketState, ids: readonly string[]): string[] => ids.filter((id) => !G.left.includes(id));

const allDone = (G: NightMarketState, ids: readonly string[]): boolean =>
  activeIds(G, ids).every((id) => G.ready.includes(id));

const dealNight = (G: NightMarketState, random: RandomApi, ids: readonly string[]): void => {
  const nightsLeft = NIGHTS - G.night + 1;
  const free = random.Shuffle(
    G.stalls.flatMap((s, i) => (s.owner === null ? [i] : [])),
  );
  const per = Math.floor(free.length / (ids.length * nightsLeft));
  ids.forEach((id, k) => {
    const stalls = free.slice(k * per, (k + 1) * per).sort((a, b) => a - b);
    for (const i of stalls) {
      const s = G.stalls[i];
      if (s) s.owner = id;
    }
    const vendors = G.vendorBag.splice(0, VENDORS_PER_NIGHT);
    G.players[id]?.vendors.push(...vendors);
    G.lastDraw[id] = { stalls, vendors };
  });
  G.log.push({ kind: 'dealt', night: G.night, stalls: per, vendors: VENDORS_PER_NIGHT });
};

// Ends the current phase for everyone. `nowMs` is server time (moves that call this are server-only).
const advance = (G: NightMarketState, random: RandomApi, ids: readonly string[], nowMs: number): void => {
  G.ready = [];
  if (G.stage === 'trade') {
    G.stage = 'place';
    G.offers = [];
    G.phaseEndsAt = phaseDeadline(G.timer, 'place', nowMs);
    return;
  }
  G.placedTonight = [];
  const income = nightlyIncome(G.stalls, MARKET.neighbours);
  for (const id of ids) {
    const p = G.players[id];
    if (p) p.coins += income[id] ?? 0;
  }
  G.log.push({ kind: 'income', night: G.night, amounts: Object.fromEntries(ids.map((id) => [id, income[id] ?? 0])) });
  G.night++;
  G.stage = 'trade';
  G.phaseEndsAt = G.night <= NIGHTS ? phaseDeadline(G.timer, 'trade', nowMs) : null;
  if (G.night <= NIGHTS) dealNight(G, random, activeIds(G, ids));
};

export const NightMarket: Game<NightMarketState> = {
  name: 'night-market',
  minPlayers: 2,
  maxPlayers: 8,

  setup: ({ ctx, random }, setupData?: unknown) => {
    const timer = parseTimer(setupData);
    const players: NightMarketState['players'] = {};
    for (const id of ctx.playOrder) players[id] = { coins: START_COINS, vendors: [] };
    const G: NightMarketState = {
      night: 1,
      stage: 'trade',
      stalls: MARKET.blockOf.map(() => ({ owner: null, vendor: null })),
      players,
      vendorBag: random.Shuffle(
        VENDOR_TYPES.flatMap((v) => Array<VendorType>(VENDOR_COPIES).fill(v)),
      ),
      offers: [],
      nextOfferId: 1,
      ready: [],
      log: [],
      lastDraw: {},
      placedTonight: [],
      timer,
      phaseEndsAt: phaseDeadline(timer, 'trade', Date.now()),
      left: [],
    };
    dealNight(G, random, ctx.playOrder);
    return G;
  },

  turn: { activePlayers: ActivePlayers.ALL },

  moves: {
    proposeTrade: ({ G, playerID }, to: unknown, give: unknown, get: unknown) => {
      if (G.left.includes(playerID)) return INVALID_MOVE;
      if (typeof to !== 'string' || !isBundle(give) || !isBundle(get)) return INVALID_MOVE;
      if (G.stage !== 'trade' || to === playerID || !G.players[to] || G.left.includes(to)) return INVALID_MOVE;
      if (isEmptyBundle(give) && isEmptyBundle(get)) return INVALID_MOVE;
      if (!holds(G, playerID, give) || !holds(G, to, get)) return INVALID_MOVE;
      G.offers.push({ id: G.nextOfferId++, from: playerID, to, give, get });
    },

    cancelOffer: ({ G, playerID }, id: unknown) => {
      if (G.left.includes(playerID)) return INVALID_MOVE;
      G.offers = G.offers.filter((o) => !(o.id === id && o.from === playerID));
    },

    respondOffer: ({ G, playerID }, id: unknown, accept: unknown) => {
      if (G.left.includes(playerID)) return INVALID_MOVE;
      if (typeof accept !== 'boolean') return INVALID_MOVE;
      const offer = G.offers.find((o) => o.id === id && o.to === playerID);
      if (!offer) return INVALID_MOVE;
      G.offers = G.offers.filter((o) => o.id !== id);
      if (!accept) {
        G.log.push({ kind: 'declined', from: offer.from, to: offer.to });
        return;
      }
      if (!holds(G, offer.from, offer.give) || !holds(G, offer.to, offer.get)) return;
      transfer(G, offer.from, offer.to, offer.give);
      transfer(G, offer.to, offer.from, offer.get);
      G.ready = G.ready.filter((p) => p !== offer.from && p !== offer.to);
      G.log.push({ kind: 'deal', a: offer.from, b: offer.to });
    },

    placeVendor: ({ G, playerID }, stall: unknown, vendor: unknown) => {
      if (G.left.includes(playerID)) return INVALID_MOVE;
      if (typeof stall !== 'number' || !isVendorType(vendor)) return INVALID_MOVE;
      const s = G.stalls[stall];
      const hand = G.players[playerID]?.vendors;
      if (G.stage !== 'place' || !s || !hand || s.owner !== playerID || s.vendor) return INVALID_MOVE;
      const at = hand.indexOf(vendor);
      if (at < 0) return INVALID_MOVE;
      hand.splice(at, 1);
      s.vendor = vendor;
      G.placedTonight.push(stall);
    },

    takeBackVendor: ({ G, playerID }, stall: unknown) => {
      if (G.left.includes(playerID)) return INVALID_MOVE;
      if (typeof stall !== 'number' || G.stage !== 'place' || !G.placedTonight.includes(stall)) return INVALID_MOVE;
      const s = G.stalls[stall];
      const hand = G.players[playerID]?.vendors;
      if (!s || !hand || s.owner !== playerID || s.vendor === null) return INVALID_MOVE;
      hand.push(s.vendor);
      s.vendor = null;
      G.placedTonight = G.placedTonight.filter((i) => i !== stall);
    },

    // Idempotent (set, not toggle) so the client can safely resend a move the server dropped as stale.
    setReady: {
      client: false,
      move: ({ G, ctx, playerID, random }, ready: unknown) => {
        if (typeof ready !== 'boolean' || G.left.includes(playerID)) return INVALID_MOVE;
        if (!ready) {
          G.ready = G.ready.filter((p) => p !== playerID);
          return;
        }
        if (G.ready.includes(playerID)) return;
        G.ready.push(playerID);
        if (allDone(G, ctx.playOrder)) advance(G, random, ctx.playOrder, Date.now());
      },
    },

    // Any client may call this when its clock shows 0; the server checks the deadline itself.
    timeUp: {
      client: false,
      move: ({ G, ctx, random }) => {
        const now = Date.now();
        if (G.timer.mode !== 'advance' || G.phaseEndsAt === null) return INVALID_MOVE;
        if (now < G.phaseEndsAt - TIME_UP_SKEW_MS) return INVALID_MOVE;
        advance(G, random, ctx.playOrder, now);
      },
    },

    quit: {
      client: false,
      move: ({ G, ctx, playerID, random }) => {
        if (G.left.includes(playerID)) return INVALID_MOVE;
        G.left.push(playerID);
        G.ready = G.ready.filter((p) => p !== playerID);
        G.offers = G.offers.filter((o) => o.from !== playerID && o.to !== playerID);
        G.log.push({ kind: 'left', player: playerID });
        // The phase may have been waiting only on the quitter.
        if (activeIds(G, ctx.playOrder).length > 0 && allDone(G, ctx.playOrder)) {
          advance(G, random, ctx.playOrder, Date.now());
        }
      },
    },
  },

  endIf: ({ G, ctx }) => {
    const stillIn = activeIds(G, ctx.playOrder);
    if (G.night <= NIGHTS && stillIn.length > 0) return undefined;
    return { winners: findWinners(G, stillIn) };
  },
};
