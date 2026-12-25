import type { Game } from 'boardgame.io';
import { ActivePlayers, INVALID_MOVE } from 'boardgame.io/core';
import { MAX_PLAYERS, MIN_PLAYERS, NIGHTS, START_COINS, VENDOR_TYPES, vendorCopies } from './constants';
import {
  activeIds, allClaimed, allDone, autoPick, drawAll, drawFor, dropFromClaim, keepFor, nextPlacer,
  resolveClaims, skipDrawer, startNight, startPlacing,
} from './flow/nightFlow';
import { MARKET } from './plots/marketLayout';
import { findWinners } from './scoring/rankLogic';
import { parseTimer, phaseDeadline, TIME_UP_SKEW_MS } from './flow/timerLogic';
import {
  dealHolds, dealParticipants, givenBy, holds, holdsAssets, isBundle, isEmptyBundle, isLegList, isVendorType, transfer,
} from './trading/offers/tradeLogic';
import type { NightMarketResult, NightMarketState, VendorType } from './types';
import { toView } from './view';

const isPlotList = (v: unknown): v is number[] => Array.isArray(v) && v.every(Number.isInteger);

// A phase's clock ran out: do what the players would have been forced to do.
const forceAdvance = (
  G: NightMarketState, random: Parameters<typeof resolveClaims>[1], ids: readonly string[], nowMs: number,
): void => {
  if (G.stage === 'draw') {
    drawAll(G, ids.length, nowMs);
    return;
  }
  if (G.stage === 'claim') {
    autoPick(G, ids);
    resolveClaims(G, random, ids, nowMs);
    return;
  }
  if (G.stage === 'trade') {
    startPlacing(G, ids, nowMs);
    return;
  }
  nextPlacer(G, ids, nowMs);
};

export const NightMarket: Game<NightMarketState> = {
  name: 'night-market',
  minPlayers: MIN_PLAYERS,
  maxPlayers: MAX_PLAYERS,

  setup: ({ ctx, random }, setupData?: unknown) => {
    const timer = parseTimer(setupData);
    const players: NightMarketState['players'] = {};
    for (const id of ctx.playOrder) players[id] = { coins: START_COINS, vendors: [] };
    const now = Date.now();
    const G: NightMarketState = {
      night: 1,
      stage: 'claim',
      stalls: MARKET.blockOf.map(() => ({ owner: null, vendor: null })),
      players,
      vendorBag: random.Shuffle(VENDOR_TYPES.flatMap((v) => Array<VendorType>(vendorCopies(v)).fill(v))),
      plotDeck: random.Shuffle(MARKET.blockOf.map((_, i) => i)),
      dealt: {},
      picks: {},
      claimed: [],
      facedown: {},
      drawOrder: [],
      drawing: 0,
      lead: random.Shuffle([...ctx.playOrder])[0] ?? '0',
      placeOrder: [],
      placing: 0,
      offers: [],
      deals: [],
      nextOfferId: 1,
      ready: [],
      log: [],
      lastDraw: {},
      timer,
      phaseEndsAt: phaseDeadline(timer, 'claim', now),
      clockStarted: false,
      left: [],
    };
    startNight(G, ctx.playOrder, now);
    return G;
  },

  playerView: ({ G, ctx, playerID }) => toView(G, playerID ?? null, ctx.numPlayers) as unknown as NightMarketState,

  turn: { activePlayers: ActivePlayers.ALL },

  moves: {
    // Phase 1: keep exactly the scheduled number of dealt deeds. Final once sent; revealed when all have chosen.
    keepPlots: {
      client: false,
      redact: true, // the move log would show the picks before the reveal
      move: ({ G, ctx, playerID, random }, plots: unknown) => {
        if (G.stage !== 'claim' || G.left.includes(playerID) || G.claimed.includes(playerID)) return INVALID_MOVE;
        const dealt = G.dealt[playerID];
        if (!dealt || !isPlotList(plots) || new Set(plots).size !== plots.length) return INVALID_MOVE;
        if (plots.length !== keepFor(G, ctx.numPlayers, playerID) || !plots.every((p) => dealt.includes(p))) return INVALID_MOVE;
        G.picks[playerID] = plots;
        G.claimed.push(playerID);
        if (allClaimed(G, ctx.playOrder)) resolveClaims(G, random, ctx.playOrder, Date.now());
      },
    },

    // Phase 2: the current drawer takes their tiles facedown. When the last has drawn, all flip together.
    drawTiles: {
      client: false,
      move: ({ G, ctx, playerID }) => {
        if (G.stage !== 'draw' || G.drawOrder[G.drawing] !== playerID) return INVALID_MOVE;
        drawFor(G, ctx.numPlayers, Date.now());
      },
    },

    proposeTrade: {
      client: false,
      move: ({ G, playerID }, to: unknown, give: unknown, get: unknown) => {
        if (G.left.includes(playerID)) return INVALID_MOVE;
        if (!isBundle(give) || !isBundle(get) || G.stage !== 'trade') return INVALID_MOVE;
        if (isEmptyBundle(give) && isEmptyBundle(get)) return INVALID_MOVE;
        if (to === null) {
          // Open offer: sold to the table for coins only, so any player can answer it.
          if (get.stalls.length > 0 || get.vendors.length > 0 || get.coins === 0 || !holds(G, playerID, give)) return INVALID_MOVE;
          G.offers.push({ id: G.nextOfferId++, from: playerID, to: null, give, get });
          return;
        }
        if (typeof to !== 'string' || to === playerID || !G.players[to] || G.left.includes(to)) return INVALID_MOVE;
        // Asking for more coins than they have must look the same as any offer: their stash is secret.
        if (!holds(G, playerID, give) || !holdsAssets(G, to, get)) return INVALID_MOVE;
        G.offers.push({ id: G.nextOfferId++, from: playerID, to, give, get });
      },
    },

    cancelOffer: ({ G, playerID }, id: unknown) => {
      if (G.left.includes(playerID)) return INVALID_MOVE;
      G.offers = G.offers.filter((o) => !(o.id === id && o.from === playerID));
      G.deals = G.deals.filter((d) => !(d.id === id && d.proposer === playerID));
    },

    // Multi-player deal: several transfers that all happen, or none, once every participant agrees.
    proposeDeal: {
      client: false,
      move: ({ G, playerID }, legs: unknown) => {
        if (G.stage !== 'trade' || G.left.includes(playerID) || !isLegList(legs)) return INVALID_MOVE;
        const people = dealParticipants(legs);
        const valid = legs.every((l) => l.from !== l.to && !isEmptyBundle(l.give)) &&
          people.length >= 2 && people.includes(playerID) &&
          people.every((p) => G.players[p] !== undefined && !G.left.includes(p));
        if (!valid || !dealHolds(G, legs, [playerID])) return INVALID_MOVE;
        G.deals.push({ id: G.nextOfferId++, proposer: playerID, legs, accepted: [playerID] });
      },
    },

    respondDeal: {
      client: false,
      move: ({ G, playerID }, id: unknown, accept: unknown) => {
        const deal = G.deals.find((d) => d.id === id);
        if (G.left.includes(playerID) || typeof accept !== 'boolean' || !deal) return INVALID_MOVE;
        const people = dealParticipants(deal.legs);
        if (!people.includes(playerID)) return INVALID_MOVE;
        if (!accept) {
          G.deals = G.deals.filter((d) => d.id !== id);
          return;
        }
        if (!holds(G, playerID, givenBy(deal.legs, playerID))) return INVALID_MOVE;
        if (!deal.accepted.includes(playerID)) deal.accepted.push(playerID);
        if (!people.every((p) => deal.accepted.includes(p))) return;
        G.deals = G.deals.filter((d) => d.id !== id);
        if (!dealHolds(G, deal.legs, people)) return;
        for (const leg of deal.legs) transfer(G, leg.from, leg.to, leg.give);
        G.offers = G.offers.filter((o) => holds(G, o.from, o.give));
        G.deals = G.deals.filter((d) => dealHolds(G, d.legs, d.accepted));
        G.ready = G.ready.filter((p) => !people.includes(p));
        G.log.push({ kind: 'groupDeal', players: people });
      },
    },

    respondOffer: {
      client: false,
      move: ({ G, playerID }, id: unknown, accept: unknown) => {
        if (G.left.includes(playerID)) return INVALID_MOVE;
        if (typeof accept !== 'boolean') return INVALID_MOVE;
        const offer = G.offers.find((o) => o.id === id && (o.to === playerID || (o.to === null && o.from !== playerID)));
        if (!offer) return INVALID_MOVE;
        if (!accept) {
          if (offer.to === null) return; // an open offer stays up for the others
          G.offers = G.offers.filter((o) => o.id !== id);
          G.log.push({ kind: 'declined', from: offer.from, to: playerID });
          return;
        }
        G.offers = G.offers.filter((o) => o.id !== id);
        if (!holds(G, offer.from, offer.give) || !holds(G, playerID, offer.get)) return;
        transfer(G, offer.from, playerID, offer.give);
        transfer(G, playerID, offer.from, offer.get);
        // Competing offers that rely on assets that just moved are void.
        G.offers = G.offers.filter((o) => holds(G, o.from, o.give));
        G.ready = G.ready.filter((p) => p !== offer.from && p !== playerID);
        G.log.push({ kind: 'deal', a: offer.from, b: playerID });
      },
    },

    // Phase 4: only the current builder may place. Placed tiles are permanent.
    placeVendor: ({ G, playerID }, stall: unknown, vendor: unknown) => {
      if (G.left.includes(playerID) || G.placeOrder[G.placing] !== playerID) return INVALID_MOVE;
      if (typeof stall !== 'number' || !isVendorType(vendor)) return INVALID_MOVE;
      const s = G.stalls[stall];
      const hand = G.players[playerID]?.vendors;
      if (G.stage !== 'place' || !s || !hand || s.owner !== playerID || s.vendor) return INVALID_MOVE;
      const at = hand.indexOf(vendor);
      if (at < 0) return INVALID_MOVE;
      hand.splice(at, 1);
      s.vendor = vendor;
      G.log.push({ kind: 'placed', player: playerID, vendor, stall });
    },

    finishPlacing: {
      client: false,
      move: ({ G, ctx, playerID }) => {
        if (G.stage !== 'place' || G.placeOrder[G.placing] !== playerID) return INVALID_MOVE;
        nextPlacer(G, ctx.playOrder, Date.now());
      },
    },

    // Idempotent (set, not toggle) so the client can safely resend a move the server dropped as stale.
    setReady: {
      client: false,
      move: ({ G, ctx, playerID }, ready: unknown) => {
        if (typeof ready !== 'boolean' || G.left.includes(playerID) || G.stage !== 'trade') return INVALID_MOVE;
        if (!ready) {
          G.ready = G.ready.filter((p) => p !== playerID);
          return;
        }
        if (G.ready.includes(playerID)) return;
        G.ready.push(playerID);
        if (allDone(G, ctx.playOrder)) startPlacing(G, ctx.playOrder, Date.now());
      },
    },

    startClock: {
      client: false,
      move: ({ G }) => {
        if (G.clockStarted) return INVALID_MOVE;
        G.clockStarted = true;
        if (G.stage === 'claim') G.phaseEndsAt = phaseDeadline(G.timer, 'claim', Date.now());
      },
    },

    // Any client may call this when its clock shows 0; the server checks the deadline itself.
    timeUp: {
      client: false,
      move: ({ G, ctx, random }) => {
        const now = Date.now();
        if (G.timer.mode !== 'advance' || G.phaseEndsAt === null) return INVALID_MOVE;
        if (now < G.phaseEndsAt - TIME_UP_SKEW_MS) return INVALID_MOVE;
        forceAdvance(G, random, ctx.playOrder, now);
      },
    },

    quit: {
      client: false,
      move: ({ G, ctx, playerID, random }) => {
        if (G.left.includes(playerID)) return INVALID_MOVE;
        G.left.push(playerID);
        G.ready = G.ready.filter((p) => p !== playerID);
        G.offers = G.offers.filter((o) => o.from !== playerID && o.to !== playerID);
        G.deals = G.deals.filter((d) => !dealParticipants(d.legs).includes(playerID));
        G.log.push({ kind: 'left', player: playerID });
        if (activeIds(G, ctx.playOrder).length === 0 || G.night > NIGHTS) return;
        const now = Date.now();
        // The phase may have been waiting only on the quitter.
        if (G.stage === 'claim') {
          dropFromClaim(G, random, playerID);
          G.claimed = G.claimed.filter((p) => p !== playerID);
          if (allClaimed(G, ctx.playOrder)) resolveClaims(G, random, ctx.playOrder, now);
        } else if (G.stage === 'draw' && G.drawOrder[G.drawing] === playerID) {
          skipDrawer(G, now);
        } else if (G.stage === 'trade' && allDone(G, ctx.playOrder)) {
          startPlacing(G, ctx.playOrder, now);
        } else if (G.stage === 'place' && G.placeOrder[G.placing] === playerID) {
          nextPlacer(G, ctx.playOrder, now);
        }
      },
    },
  },

  endIf: ({ G, ctx }): NightMarketResult | undefined => {
    const stillIn = activeIds(G, ctx.playOrder);
    if (G.night <= NIGHTS && stillIn.length > 0) return undefined;
    return {
      winners: findWinners(G, stillIn),
      coins: Object.fromEntries(Object.entries(G.players).map(([id, p]) => [id, p.coins])),
    };
  },
};
