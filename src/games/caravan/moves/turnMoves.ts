import { INVALID_MOVE } from 'boardgame.io/core';
import { canTakeWithBroker, MARKET_MAX, tileKind, type TileId } from '../constants';
import { auctionOrder } from '../flow/auctionLogic';
import { endAction, endSeason, tableauOf } from '../flow/flow';
import type { CaravanState } from '../types';
import { isIndex, myTurn, serverMove } from './guards';

const startAuction = (G: CaravanState, order: readonly string[], trigger: string, voluntary: boolean) => {
  G.stage = { kind: 'auction', trigger, voluntary, order: auctionOrder(G, order, trigger), step: 0, high: null };
};

export const turnMoves = {
  draw: serverMove(({ G, ctx, playerID }) => {
    if (!myTurn(G, playerID) || G.market.length >= MARKET_MAX) return INVALID_MOVE;
    const tile = G.bag.pop();
    if (tile === undefined) return INVALID_MOVE;
    if (tileKind(tile) !== 'bell') {
      G.market.push(tile);
      G.log.push({ kind: 'draw', player: playerID, tile });
      endAction(G, ctx.playOrder, playerID);
      return;
    }
    G.bells += 1;
    G.log.push({ kind: 'bell', player: playerID, slot: G.bells, of: G.trackSize });
    if (G.bells >= G.trackSize) {
      G.log.push({ kind: 'trackFull' });
      endSeason(G, ctx.playOrder);
      return;
    }
    startAuction(G, ctx.playOrder, playerID, false);
  }),

  ringBell: serverMove(({ G, ctx, playerID }) => {
    if (!myTurn(G, playerID)) return INVALID_MOVE;
    G.log.push({ kind: 'ring', player: playerID });
    startAuction(G, ctx.playOrder, playerID, true);
  }),

  useBroker: serverMove(({ G, ctx, playerID }, indexes) => {
    if (!myTurn(G, playerID) || !Array.isArray(indexes) || indexes.length === 0) return INVALID_MOVE;
    if (!indexes.every((i) => isIndex(i, G.market.length)) || new Set(indexes).size !== indexes.length) return INVALID_MOVE;
    const mine = tableauOf(G, playerID);
    if (mine.filter((t) => t === 'broker').length < indexes.length) return INVALID_MOVE;
    const taken = indexes.map((i) => G.market[i]).filter((t): t is TileId => t !== undefined);
    // Brokers can never take a Setback, a Bell or another Broker.
    if (taken.some((t) => !canTakeWithBroker(t))) return INVALID_MOVE;
    for (let n = 0; n < indexes.length; n += 1) mine.splice(mine.indexOf('broker'), 1);
    G.market = G.market.filter((_, i) => !indexes.includes(i));
    mine.push(...taken);
    G.log.push({ kind: 'broker', player: playerID, tiles: taken });
    endAction(G, ctx.playOrder, playerID);
  }),
};
