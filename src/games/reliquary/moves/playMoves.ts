import { INVALID_MOVE } from 'boardgame.io/core';
import { CARDS } from '../rules/cards';
import { openSale, sell } from '../flow/saleFlow';
import { countCard } from '../flow/turnFlow';
import { clockwise } from '../rules/seatLogic';
import { isAmount, isIndex, serverMove, type MoveFn } from './guards';

const play: MoveFn = ({ G, ctx, playerID }, index) => {
  const hand = G.hands[playerID] ?? [];
  if (G.stage.kind !== 'play' || G.stage.actor !== playerID || !isIndex(index, hand.length)) return INVALID_MOVE;
  const [card] = hand.splice(index, 1);
  const def = card === undefined ? undefined : CARDS[card];
  if (card === undefined || !def) return INVALID_MOVE;
  G.log.push({ kind: 'play', player: playerID, card });
  if (countCard(G, ctx.playOrder, playerID, card)) return;
  if (def.auction === 'paired') {
    G.stage = { kind: 'pairing', seller: playerID, card, queue: clockwise(ctx.playOrder, playerID) };
    return;
  }
  openSale(G, ctx.playOrder, playerID, [card], def.auction);
};

/** Add a second card to a Paired Lot, or null to decline. */
const pair: MoveFn = ({ G, ctx, playerID }, index) => {
  const stage = G.stage;
  if (stage.kind !== 'pairing' || stage.queue[0] !== playerID) return INVALID_MOVE;
  if (index === null) {
    const queue = stage.queue.slice(1);
    G.log.push({ kind: 'pass', player: playerID });
    if (queue.length > 0) G.stage = { ...stage, queue };
    else sell(G, ctx.playOrder, stage.seller, { player: stage.seller, amount: 0 }, [stage.card]);
    return;
  }
  const hand = G.hands[playerID] ?? [];
  if (!isIndex(index, hand.length)) return INVALID_MOVE;
  const card = hand[index];
  const def = card === undefined ? undefined : CARDS[card];
  if (card === undefined || !def) return INVALID_MOVE;
  if (def.auction === 'paired' || def.workshop !== CARDS[stage.card]?.workshop) return INVALID_MOVE;
  hand.splice(index, 1);
  G.log.push({ kind: 'pair', player: playerID, card });
  if (countCard(G, ctx.playOrder, playerID, card)) return;
  openSale(G, ctx.playOrder, playerID, [stage.card, card], def.auction);
};

const setPrice: MoveFn = ({ G, ctx, playerID }, amount) => {
  const stage = G.stage;
  if (stage.kind !== 'price' || stage.seller !== playerID) return INVALID_MOVE;
  if (!isAmount(amount, G.cash[playerID] ?? 0)) return INVALID_MOVE;
  G.log.push({ kind: 'price', player: playerID, amount });
  const queue = clockwise(ctx.playOrder, playerID).slice(1);
  G.stage = { kind: 'offer', seller: playerID, cards: stage.cards, price: amount, queue };
};

export const playMoves = {
  play: serverMove(play),
  pair: serverMove(pair),
  setPrice: serverMove(setPrice),
};
