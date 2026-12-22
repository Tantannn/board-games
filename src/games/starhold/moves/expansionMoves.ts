import { INVALID_MOVE } from 'boardgame.io/core';
import {
  HOLO_MAX_MARKS, ROLE, SECTOR_BY_ID, slotOf, STAR_SCOUT_GAIN, TRIBUTE_AMOUNT, type SectorId,
} from '../constants';
import { activeSeats, draw, settleTribute } from '../flow/flow';
import { isComplete } from '../sectors/sectorLogic';
import type { StarholdState } from '../types';
import { canUse, dropMark, inDeck, isIndex, isIndexList, isRole, myTurn, removeAt, serverMove, shielded } from './guards';


const liveOther = (G: StarholdState, seats: readonly string[], me: string, target: unknown): target is string =>
  typeof target === 'string' && target !== me && activeSeats(G, seats).includes(target);

/** Envoy price: the cost gap if the sector taken is dearer, +1 behind a Deflector Grid. */
export const exchangeCost = (
  mine: string, theirs: string, theirStation: readonly string[],
  myMarks: readonly string[] = [], theirMarks: readonly string[] = [],
): number => {
  const cost = (id: string, marks: readonly string[]) => SECTOR_BY_ID[id as keyof typeof SECTOR_BY_ID].cost + (marks.includes(id) ? 1 : 0);
  const guard = theirs !== 'deflectorGrid' && theirStation.includes('deflectorGrid') ? 1 : 0;
  return Math.max(0, cost(theirs, theirMarks) - cost(mine, myMarks)) + guard;
};

export const expansionMoves = {
  hijack: serverMove(({ G, playerID }, role) => {
    const t = myTurn(G, playerID);
    if (!t || t.call !== ROLE.neuralHijacker || !canUse(t, 'ability')) return INVALID_MOVE;
    if (!isRole(role) || !inDeck(G, role) || role === t.call || slotOf(role) < slotOf(t.call)) return INVALID_MOVE;
    G.hijack = { role, by: playerID };
    t.turn.used.push('ability');
    G.log.push({ kind: 'hijackSet', player: playerID });
  }),

  spyLook: serverMove(({ G, ctx, playerID }, target) => {
    const t = myTurn(G, playerID);
    if (!t || t.call !== ROLE.corporateSpy || !canUse(t, 'ability') || !liveOther(G, ctx.playOrder, playerID, target)) {
      return INVALID_MOVE;
    }
    t.turn.spyTarget = target;
  }),

  spyTake: serverMove(({ G, playerID }, index) => {
    const t = myTurn(G, playerID);
    const target = t?.turn.spyTarget ?? null;
    const theirs = target === null ? undefined : G.hands[target];
    const mine = G.hands[playerID];
    if (!t || target === null || !theirs || !mine || !canUse(t, 'ability') || !isIndex(index, theirs.length)) return INVALID_MOVE;
    const [card] = removeAt(theirs, [index]);
    if (!card) return INVALID_MOVE;
    mine.push(card);
    t.turn.spyCard = card;
    t.turn.used.push('ability');
    G.log.push({ kind: 'spied', player: playerID, target });
  }),

  assignChip: serverMove(({ G, ctx, playerID }, target) => {
    const t = myTurn(G, playerID);
    if (!t || t.call !== ROLE.galacticCeo || !canUse(t, 'ability') || !liveOther(G, ctx.playOrder, playerID, target)) {
      return INVALID_MOVE;
    }
    G.chip = target;
    t.turn.used.push('ability');
    G.log.push({ kind: 'chipGiven', from: playerID, to: target });
    const payer = G.players[target];
    const owes = (payer?.credits ?? 0) >= TRIBUTE_AMOUNT || (G.hands[target]?.length ?? 0) > 0;
    G.tribute = owes ? { payer: target, to: playerID } : null;
  }),

  // The payer answers out of turn: everyone can move at any time, so this checks who owes.
  payTribute: serverMove(({ G, playerID }, what, card) => {
    const tribute = G.tribute;
    if (!tribute || tribute.payer !== playerID) return INVALID_MOVE;
    if (what === 'credit' && (G.players[playerID]?.credits ?? 0) >= TRIBUTE_AMOUNT) {
      settleTribute(G, 'credit', 0);
      return;
    }
    if (what === 'card' && isIndex(card, G.hands[playerID]?.length ?? 0)) settleTribute(G, 'card', card);
    else return INVALID_MOVE;
  }),

  // AI Overseer: the single richest player (no tie) pays 1 Credit.
  overseerTax: serverMove(({ G, ctx, playerID }) => {
    const t = myTurn(G, playerID);
    const me = G.players[playerID];
    if (!t || !me || t.call !== ROLE.aiOverseer || !canUse(t, 'ability')) return INVALID_MOVE;
    const ranked = activeSeats(G, ctx.playOrder)
      .map((id) => ({ id, credits: G.players[id]?.credits ?? 0 }))
      .sort((a, b) => b.credits - a.credits);
    const top = ranked[0];
    if (!top || top.id === playerID || top.credits < TRIBUTE_AMOUNT || ranked[1]?.credits === top.credits) return INVALID_MOVE;
    const rich = G.players[top.id];
    if (!rich) return INVALID_MOVE;
    rich.credits -= TRIBUTE_AMOUNT;
    me.credits += TRIBUTE_AMOUNT;
    t.turn.used.push('ability');
    G.log.push({ kind: 'taxed', from: top.id, to: playerID });
  }),

  // Star-Scout replaces gathering: 4 Credits or 4 cards, and no building this turn.
  scout: serverMove(({ G, playerID, random }, how) => {
    const t = myTurn(G, playerID);
    const me = G.players[playerID];
    const hand = G.hands[playerID];
    if (!t || !me || !hand || t.call !== ROLE.starScout || t.turn.gathered || (how !== 'credits' && how !== 'cards')) {
      return INVALID_MOVE;
    }
    if (how === 'credits') me.credits += STAR_SCOUT_GAIN;
    else hand.push(...draw(G, random, STAR_SCOUT_GAIN));
    t.turn.gathered = true;
    t.turn.used.push('ability');
    G.log.push({ kind: 'scouted', player: playerID, how });
  }),

  exchange: serverMove(({ G, ctx, playerID }, mineIndex, target, theirIndex) => {
    const t = myTurn(G, playerID);
    const me = G.players[playerID];
    if (!t || !me || t.call !== ROLE.envoy || !canUse(t, 'ability') || !liveOther(G, ctx.playOrder, playerID, target)) {
      return INVALID_MOVE;
    }
    const them = G.players[target];
    if (!them || !isIndex(mineIndex, me.station.length) || !isIndex(theirIndex, them.station.length)) return INVALID_MOVE;
    const mine = me.station[mineIndex];
    const theirs = them.station[theirIndex];
    if (!mine || !theirs || mine === 'bunkerVault' || theirs === 'bunkerVault' || isComplete(them.station, G.goal)) return INVALID_MOVE;
    if (shielded(G, target)) return INVALID_MOVE;
    // Neither player may end up with two sectors of the same name (unless they own a 3D Megaprinter).
    const clash = (station: readonly SectorId[], leaving: SectorId, arriving: SectorId) => {
      const rest = station.filter((_, i) => i !== station.indexOf(leaving));
      return rest.includes(arriving) && !rest.includes('megaprinter');
    };
    if (clash(me.station, mine, theirs) || clash(them.station, theirs, mine)) return INVALID_MOVE;
    const price = exchangeCost(mine, theirs, them.station, me.marks, them.marks);
    if (me.credits < price) return INVALID_MOVE;
    me.credits -= price;
    them.credits += price;
    me.station[mineIndex] = theirs;
    them.station[theirIndex] = mine;
    dropMark(G, playerID, mine);
    dropMark(G, target, theirs);
    t.turn.used.push('ability');
    G.log.push({ kind: 'exchanged', player: playerID, target, mine, theirs, paid: price });
  }),

  holoUpgrade: serverMove(({ G, playerID }, sectors) => {
    const t = myTurn(G, playerID);
    const me = G.players[playerID];
    if (!t || !me || t.call !== ROLE.holoDesigner || !canUse(t, 'ability')) return INVALID_MOVE;
    if (!isIndexList(sectors, me.station.length) || sectors.length === 0 || sectors.length > HOLO_MAX_MARKS) return INVALID_MOVE;
    const ids = sectors.flatMap((i) => me.station[i] ?? []);
    if (new Set(ids).size !== ids.length || ids.some((id) => me.marks.includes(id)) || me.credits < ids.length) {
      return INVALID_MOVE;
    }
    me.credits -= ids.length;
    me.marks.push(...ids);
    t.turn.used.push('ability');
    G.log.push({ kind: 'upgraded', player: playerID, count: ids.length });
  }),
};

