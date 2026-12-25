import { INVALID_MOVE } from 'boardgame.io/core';
import { GATHER_CREDITS, GATHER_SCAN, MINE_BONUS, ROLE, SCANNER_SCAN, TARIFF_GAIN } from '../constants';
import { draw } from '../flow/deck';
import { afterGather, finishTurn, markComplete } from '../flow/flow';
import { controllerOf } from '../flow/seats';
import {
  buildClosed, buildCost, checkBuildable, hasSector, incomeCount, incomeTypeOf, isFreeBuild, marksWithout,
} from '../sectors/sectorLogic';
import type { StarholdState } from '../types';
import { canUse, isIndex, isIndexList, myTurn, removeAt, serverMove } from './guards';

export const turnMoves = {
  gather: serverMove(({ G, ctx, playerID, random }, how) => {
    const t = G.stage.kind === 'turn' && G.stage.actor === playerID ? G.stage : null;
    const me = G.players[playerID];
    const hand = G.hands[playerID];
    if (!t || !me || !hand || t.turn.gathered || (how !== 'credits' && how !== 'cards')) return INVALID_MOVE;
    if (how === 'credits') {
      me.credits += GATHER_CREDITS + (hasSector(me.station, 'asteroidMine') ? MINE_BONUS : 0);
    } else {
      const scan = draw(G, hasSector(me.station, 'deepSpaceScanner') ? SCANNER_SCAN : GATHER_SCAN);
      if (hasSector(me.station, 'dataArchive') || scan.length <= 1) hand.push(...scan);
      else t.turn.pending = scan;
    }
    t.turn.gathered = true;
    G.log.push({ kind: 'gather', player: playerID, how });
    if (t.turn.pending.length === 0) afterGather(G, random, ctx.playOrder);
  }),

  keepCard: serverMove(({ G, ctx, playerID, random }, index) => {
    const t = G.stage.kind === 'turn' && G.stage.actor === playerID ? G.stage : null;
    const hand = G.hands[playerID];
    if (!t || !hand || !isIndex(index, t.turn.pending.length)) return INVALID_MOVE;
    const [kept] = removeAt(t.turn.pending, [index]);
    if (kept) hand.push(kept);
    G.deck.push(...t.turn.pending);
    t.turn.pending = [];
    afterGather(G, random, ctx.playOrder);
  }),

  collectIncome: serverMove(({ G, playerID }) => {
    const t = myTurn(G, playerID);
    const me = G.players[playerID];
    const type = t ? incomeTypeOf(t.call) : null;
    if (!t || !me || type === null || !canUse(t, 'income')) return INVALID_MOVE;
    const credits = incomeCount(me.station, type);
    me.credits += credits;
    t.turn.used.push('income');
    G.log.push({ kind: 'income', player: playerID, credits });
  }),

  build: serverMove(({ G, playerID }, cardIndex, payment) => {
    const t = myTurn(G, playerID);
    const me = G.players[playerID];
    const hand = G.hands[playerID];
    const pay = parsePayment(payment);
    if (!t || !me || !hand || !t.turn.gathered || !isIndex(cardIndex, hand.length) || !pay) return INVALID_MOVE;
    const card = hand[cardIndex];
    if (!card) return INVALID_MOVE;
    if (t.call === ROLE.starScout || buildClosed(t.call, t.turn)) return INVALID_MOVE;
    const free = isFreeBuild(card, t.turn);
    if (!free && t.turn.built >= t.turn.buildLimit) return INVALID_MOVE;

    let station = [...me.station];
    let spend = buildCost(card, station);
    let handCards: number[] = [];
    let destroyed: number[] = [];
    if (pay.kind === 'scaffold') {
      const at = station.indexOf('naniteScaffold');
      if (at < 0) return INVALID_MOVE;
      destroyed = [at];
      spend = 0;
    } else if (pay.kind === 'sacrifice') {
      if (card !== 'cryoCrypt' || !isIndex(pay.sector, station.length)) return INVALID_MOVE;
      destroyed = [pay.sector];
      spend = 0;
    } else if (pay.cards.length > 0) {
      const ok = card === 'smugglersCove' && isIndexList(pay.cards, hand.length)
        && !pay.cards.includes(cardIndex) && pay.cards.length <= spend;
      if (!ok) return INVALID_MOVE;
      handCards = pay.cards;
      spend -= pay.cards.length;
    }
    if (destroyed.length > 0) station = station.filter((_, i) => !destroyed.includes(i));
    // Having taken a card, the Corporate Spy may build duplicates for the rest of the turn.
    if (checkBuildable(card, station, t.turn.spyCard !== null) !== 'ok' || me.credits < spend) return INVALID_MOVE;

    G.deck.push(...me.station.filter((_, i) => destroyed.includes(i)));
    for (const i of destroyed) me.marks = marksWithout(me.station, i, me.marks);
    const paidWith = handCards.flatMap((i) => hand[i] ?? []);
    removeAt(hand, [cardIndex, ...handCards]);
    G.deck.push(...paidWith);
    me.credits -= spend;
    me.station = [...station, card];
    if (card === 'anomalyZone') me.anomalyRound = G.round;
    if (card === t.turn.spyCard) t.turn.spyBuilt = true;
    if (!free) t.turn.built++;
    t.turn.spent += spend;
    payTariff(G, playerID);
    G.log.push({ kind: 'built', player: playerID, sector: card });
    markComplete(G, playerID);
  }),

  matterConvert: serverMove(({ G, playerID }, cardIndex) => {
    const t = myTurn(G, playerID);
    const me = G.players[playerID];
    const hand = G.hands[playerID];
    if (!t || !me || !hand || !isIndex(cardIndex, hand.length)) return INVALID_MOVE;
    if (!hasSector(me.station, 'matterConverter') || !canUse(t, 'matterConverter')) return INVALID_MOVE;
    G.deck.push(...removeAt(hand, [cardIndex]));
    me.credits += 2;
    t.turn.used.push('matterConverter');
  }),

  tuck: serverMove(({ G, playerID }, cardIndex) => {
    const t = myTurn(G, playerID);
    const me = G.players[playerID];
    const hand = G.hands[playerID];
    if (!t || !me || !hand || !isIndex(cardIndex, hand.length)) return INVALID_MOVE;
    if (!hasSector(me.station, 'xenoVault') || !canUse(t, 'xenoVault')) return INVALID_MOVE;
    removeAt(hand, [cardIndex]);
    me.tucked++;
    t.turn.used.push('xenoVault');
  }),

  fabricate: serverMove(({ G, playerID }) => {
    const t = myTurn(G, playerID);
    const me = G.players[playerID];
    const hand = G.hands[playerID];
    if (!t || !me || !hand || !hasSector(me.station, 'nanoFabricator') || !canUse(t, 'nanoFabricator')) return INVALID_MOVE;
    if (me.credits < 2) return INVALID_MOVE;
    me.credits -= 2;
    hand.push(...draw(G, 3));
    t.turn.used.push('nanoFabricator');
  }),

  endTurn: serverMove(({ G, ctx, playerID, random }) => {
    const t = myTurn(G, playerID);
    if (!t || !t.turn.gathered || G.tribute !== null) return INVALID_MOVE;
    finishTurn(G, random, ctx.playOrder);
  }),
};

// Tariff Droid: every other builder pays it 1 Credit per sector once it has been called, if they have any left.
const payTariff = (G: StarholdState, builder: string): void => {
  const droid = G.reveals[ROLE.tariffDroid] === undefined ? null : controllerOf(G, ROLE.tariffDroid);
  const owner = droid === null ? undefined : G.players[droid];
  const payer = G.players[builder];
  if (droid === null || droid === builder || !owner || !payer || payer.credits < TARIFF_GAIN) return;
  payer.credits -= TARIFF_GAIN;
  owner.credits += TARIFF_GAIN;
  G.log.push({ kind: 'tariff', player: droid, from: builder });
};

type Payment =
  | { kind: 'pay'; cards: number[] }
  | { kind: 'scaffold' }
  | { kind: 'sacrifice'; sector: number };

const parsePayment = (x: unknown): Payment | null => {
  if (typeof x !== 'object' || x === null || !('kind' in x)) return null;
  if (x.kind === 'scaffold') return { kind: 'scaffold' };
  if (x.kind === 'sacrifice' && 'sector' in x && typeof x.sector === 'number') return { kind: 'sacrifice', sector: x.sector };
  if (x.kind === 'pay') return { kind: 'pay', cards: 'cards' in x && Array.isArray(x.cards) ? x.cards.map(Number) : [] };
  return null;
};
