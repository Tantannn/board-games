import { INVALID_MOVE } from 'boardgame.io/core';
import { GATHER_CREDITS, GATHER_SCAN, MINE_BONUS, ROLE, SCANNER_SCAN, TARIFF_GAIN } from '../constants';
import { draw, finishTurn, markComplete } from '../flow/flow';
import {
  buildCost, checkBuildable, hasSector, incomeCount, incomeTypeOf,
} from '../sectors/sectorLogic';
import type { StarholdState } from '../types';
import { canUse, dropMark, isIndex, isIndexList, myTurn, removeAt, serverMove } from './guards';

export const turnMoves = {
  gather: serverMove(({ G, playerID, random }, how) => {
    const t = myTurn(G, playerID);
    const me = G.players[playerID];
    const hand = G.hands[playerID];
    if (!t || !me || !hand || t.turn.gathered || t.call === ROLE.starScout || (how !== 'credits' && how !== 'cards')) return INVALID_MOVE;
    if (how === 'credits') {
      me.credits += GATHER_CREDITS + (hasSector(me.station, 'asteroidMine') ? MINE_BONUS : 0);
    } else {
      const scan = draw(G, random, hasSector(me.station, 'deepSpaceScanner') ? SCANNER_SCAN : GATHER_SCAN);
      if (hasSector(me.station, 'dataArchive') || scan.length <= 1) hand.push(...scan);
      else t.turn.pending = scan;
    }
    t.turn.gathered = true;
    G.log.push({ kind: 'gather', player: playerID, how });
  }),

  keepCard: serverMove(({ G, playerID }, index) => {
    const t = G.stage.kind === 'turn' && G.stage.actor === playerID ? G.stage : null;
    const hand = G.hands[playerID];
    if (!t || !hand || !isIndex(index, t.turn.pending.length)) return INVALID_MOVE;
    const [kept] = removeAt(t.turn.pending, [index]);
    if (kept) hand.push(kept);
    G.deck.push(...t.turn.pending);
    t.turn.pending = [];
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
    if (t.call === ROLE.starScout) return INVALID_MOVE;
    // The card taken by the Corporate Spy may be built on top of the normal build, duplicates allowed.
    const bonus = t.call === ROLE.corporateSpy && t.turn.spyCard === card && !t.turn.spyBuilt;
    const free = card === 'shuttleBay' || bonus;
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
    if (checkBuildable(card, bonus ? station.filter((x) => x !== card) : station) !== 'ok' || me.credits < spend) return INVALID_MOVE;

    const lost = me.station.filter((_, i) => destroyed.includes(i));
    G.discard.push(...lost);
    const paidWith = handCards.flatMap((i) => hand[i] ?? []);
    removeAt(hand, [cardIndex, ...handCards]);
    G.discard.push(...paidWith);
    me.credits -= spend;
    me.station = [...station, card];
    for (const gone of lost) dropMark(G, playerID, gone);
    if (card === 'anomalyZone') me.anomalyRound = G.round;
    if (bonus) t.turn.spyBuilt = true;
    else if (!free) t.turn.built++;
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
    G.discard.push(...removeAt(hand, [cardIndex]));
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

  fabricate: serverMove(({ G, playerID, random }) => {
    const t = myTurn(G, playerID);
    const me = G.players[playerID];
    const hand = G.hands[playerID];
    if (!t || !me || !hand || !hasSector(me.station, 'nanoFabricator') || !canUse(t, 'nanoFabricator')) return INVALID_MOVE;
    if (me.credits < 2) return INVALID_MOVE;
    me.credits -= 2;
    hand.push(...draw(G, random, 3));
    t.turn.used.push('nanoFabricator');
  }),

  endTurn: serverMove(({ G, ctx, playerID, random }) => {
    const t = myTurn(G, playerID);
    if (!t || !t.turn.gathered || G.tribute !== null) return INVALID_MOVE;
    finishTurn(G, random, ctx.playOrder);
  }),
};

// Tariff Droid: 1 Credit for every sector others build after the Droid has been called this round.
const payTariff = (G: StarholdState, builder: string): void => {
  const droid = G.reveals[ROLE.tariffDroid];
  if (droid === undefined || droid === builder || G.eliminated === ROLE.tariffDroid || G.left.includes(droid)) return;
  const owner = G.players[droid];
  if (!owner) return;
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
