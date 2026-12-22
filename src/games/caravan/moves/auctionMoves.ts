import { INVALID_MOVE } from 'boardgame.io/core';
import { isTileId, type TileId } from '../constants';
import { awardLot } from '../flow/auctionLogic';
import { endAction, resolveSetbacks, sealsOf, tableauOf } from '../flow/flow';
import { isValidChoice, planSetback, discardTiles } from '../setbacks/setbackLogic';
import type { CaravanState, Stage } from '../types';
import { serverMove } from './guards';

type Auction = Extract<Stage, { kind: 'auction' }>;

const auctionOf = (G: CaravanState): Auction | null => (G.stage.kind === 'auction' ? G.stage : null);
const bidderOf = (a: Auction): string | undefined => a.order[a.step];

// After the last bidder: the high bidder wins the lot, or (Bell draw, nobody bid) the row stays.
const settle = (G: CaravanState, order: readonly string[], a: Auction): void => {
  if (a.high === null) {
    G.log.push({ kind: 'noSale' });
    return endAction(G, order, a.trigger);
  }
  const { player, seal } = a.high;
  const lot = awardLot(G, player, seal);
  G.log.push({ kind: 'won', player, seal, tiles: lot.tiles });
  resolveSetbacks(G, order, player, lot.setbacks, a.trigger);
};

const nextBidder = (G: CaravanState, order: readonly string[], a: Auction): void => {
  a.step += 1;
  if (a.step >= a.order.length) settle(G, order, a);
};

export const auctionMoves = {
  bid: serverMove(({ G, ctx, playerID }, seal) => {
    const a = auctionOf(G);
    if (!a || bidderOf(a) !== playerID || typeof seal !== 'number') return INVALID_MOVE;
    if (!sealsOf(G, playerID).up.includes(seal) || seal <= (a.high?.seal ?? 0)) return INVALID_MOVE;
    a.high = { player: playerID, seal };
    G.log.push({ kind: 'bid', player: playerID, seal });
    nextBidder(G, ctx.playOrder, a);
  }),

  pass: serverMove(({ G, ctx, playerID }) => {
    const a = auctionOf(G);
    if (!a || bidderOf(a) !== playerID) return INVALID_MOVE;
    // Ringing the bell obliges the ringer to bid when everyone else passed.
    if (a.voluntary && a.high === null && a.trigger === playerID) return INVALID_MOVE;
    G.log.push({ kind: 'pass', player: playerID });
    nextBidder(G, ctx.playOrder, a);
  }),

  chooseDiscards: serverMove(({ G, ctx, playerID }, tiles) => {
    const s = G.stage;
    const head = s.kind === 'setback' ? s.queue[0] : undefined;
    if (s.kind !== 'setback' || s.actor !== playerID || head === undefined) return INVALID_MOVE;
    if (!Array.isArray(tiles) || !tiles.every(isTileId)) return INVALID_MOVE;
    const picked: TileId[] = tiles;
    const mine = tableauOf(G, playerID);
    const plan = planSetback(head, mine);
    if (plan.kind !== 'choose' || !isValidChoice(plan, picked)) return INVALID_MOVE;
    discardTiles(mine, picked);
    G.log.push({ kind: 'setback', player: playerID, tile: head, lost: picked.length });
    resolveSetbacks(G, ctx.playOrder, playerID, s.queue.slice(1), s.from);
  }),
};
