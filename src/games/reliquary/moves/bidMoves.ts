import { INVALID_MOVE } from 'boardgame.io/core';
import { sell } from '../flow/saleFlow';
import { sealedWinner } from '../rules/seatLogic';
import type { ReliquaryState, Stage } from '../types';
import { isAmount, serverMove, type MoveCtx, type MoveFn } from './guards';

type Of<K extends Stage['kind']> = Extract<Stage, { kind: K }>;

const sealedBid = (
  G: ReliquaryState, seats: readonly string[], stage: Of<'sealed'>, player: string, amount: number,
): void => {
  G.sealedBids[player] = amount;
  const waiting = stage.waiting.filter((id) => id !== player);
  if (waiting.length > 0) {
    G.stage = { ...stage, waiting };
    return;
  }
  for (const id of seats) G.log.push({ kind: 'sealed', player: id, amount: G.sealedBids[id] ?? 0 });
  const winner = sealedWinner(G.sealedBids, seats, stage.seller);
  G.sealedBids = {};
  sell(G, seats, stage.seller, winner, stage.cards);
};

/** Single-Round: after the current player acts. A lot nobody wanted goes to the Auctioneer free. */
const nextInLine = (G: ReliquaryState, seats: readonly string[], stage: Of<'single'>): void => {
  const queue = stage.queue.slice(1);
  const unwanted = stage.high === null && queue[0] === stage.seller;
  if (queue.length > 0 && !unwanted) {
    G.stage = { ...stage, queue };
    return;
  }
  sell(G, seats, stage.seller, stage.high ?? { player: stage.seller, amount: 0 }, stage.cards);
};

const bid: MoveFn = ({ G, ctx, playerID }: MoveCtx, amount) => {
  const stage = G.stage;
  if (!isAmount(amount, G.cash[playerID] ?? 0)) return INVALID_MOVE;
  if (stage.kind === 'sealed') {
    if (!stage.waiting.includes(playerID)) return INVALID_MOVE;
    return sealedBid(G, ctx.playOrder, stage, playerID, amount);
  }
  if (stage.kind !== 'open' && stage.kind !== 'single') return INVALID_MOVE;
  if (amount <= (stage.high?.amount ?? 0)) return INVALID_MOVE;
  const high = { player: playerID, amount };
  if (stage.kind === 'open') {
    if (stage.high?.player === playerID) return INVALID_MOVE;
    G.log.push({ kind: 'bid', player: playerID, amount });
    G.stage = { ...stage, high, passed: [] };
    return;
  }
  if (stage.queue[0] !== playerID) return INVALID_MOVE;
  G.log.push({ kind: 'bid', player: playerID, amount });
  nextInLine(G, ctx.playOrder, { ...stage, high });
};

const pass: MoveFn = ({ G, ctx, playerID }) => {
  const stage = G.stage;
  switch (stage.kind) {
    case 'open': {
      if (stage.high?.player === playerID || stage.passed.includes(playerID)) return INVALID_MOVE;
      const passed = [...stage.passed, playerID];
      G.log.push({ kind: 'pass', player: playerID });
      // With no bid the lot is the Auctioneer's anyway, so their own pass is not needed.
      const holder = stage.high?.player ?? stage.seller;
      const done = ctx.playOrder.every((id) => id === holder || passed.includes(id));
      if (!done) G.stage = { ...stage, passed };
      else sell(G, ctx.playOrder, stage.seller, stage.high ?? { player: stage.seller, amount: 0 }, stage.cards);
      return;
    }
    case 'single':
      if (stage.queue[0] !== playerID) return INVALID_MOVE;
      G.log.push({ kind: 'pass', player: playerID });
      return nextInLine(G, ctx.playOrder, stage);
    case 'offer': {
      if (stage.queue[0] !== playerID) return INVALID_MOVE;
      G.log.push({ kind: 'pass', player: playerID });
      const queue = stage.queue.slice(1);
      if (queue.length > 0) G.stage = { ...stage, queue };
      // Everyone declined: the Auctioneer must buy at their own price.
      else sell(G, ctx.playOrder, stage.seller, { player: stage.seller, amount: stage.price }, stage.cards);
      return;
    }
    default:
      return INVALID_MOVE;
  }
};

const buy: MoveFn = ({ G, ctx, playerID }) => {
  const stage = G.stage;
  if (stage.kind !== 'offer' || stage.queue[0] !== playerID) return INVALID_MOVE;
  if ((G.cash[playerID] ?? 0) < stage.price) return INVALID_MOVE;
  sell(G, ctx.playOrder, stage.seller, { player: playerID, amount: stage.price }, stage.cards);
};

export const bidMoves = {
  bid: serverMove(bid),
  pass: serverMove(pass),
  buy: serverMove(buy),
};
