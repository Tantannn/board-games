import { INVALID_MOVE } from 'boardgame.io/core';
import {
  HOLO_MAX_MARKS, ROLE, SECTOR_BY_ID, slotOf, STAR_SCOUT_GAIN, TRIBUTE_AMOUNT, type SectorId,
} from '../constants';
import { draw } from '../flow/deck';
import { callFrom, markComplete } from '../flow/flow';
import { activeSeats } from '../flow/seats';
import { settleTribute } from '../flow/tribute';
import { isComplete, isMarked, marksWithout } from '../sectors/sectorLogic';
import type { StarholdState } from '../types';
import { canUse, inDeck, isIndex, isIndexList, isRole, myTurn, removeAt, serverMove, shielded } from './guards';


const liveOther = (G: StarholdState, seats: readonly string[], me: string, target: unknown): target is string =>
  typeof target === 'string' && target !== me && activeSeats(G, seats).includes(target);

/** Envoy price: the cost gap if the sector taken is dearer, +1 behind a Deflector Grid. Holo-Designer tokens raise a cost by 1. */
export const exchangeCost = (
  mine: SectorId, theirs: SectorId, theirStation: readonly SectorId[], mineMarked = false, theirsMarked = false,
): number => {
  const cost = (id: SectorId, marked: boolean) => SECTOR_BY_ID[id].cost + (marked ? 1 : 0);
  const guard = theirs !== 'deflectorGrid' && theirStation.includes('deflectorGrid') ? 1 : 0;
  return Math.max(0, cost(theirs, theirsMarked) - cost(mine, mineMarked)) + guard;
};

export const expansionMoves = {
  // Pauses the turn right after gathering; `finishTurn` resumes it once the hijacked holder has gathered.
  hijack: serverMove(({ G, ctx, playerID, random }, role) => {
    const t = myTurn(G, playerID);
    if (!t || t.call !== ROLE.neuralHijacker || !t.turn.gathered || t.turn.built > 0) return INVALID_MOVE;
    if (!isRole(role) || !inDeck(G, role) || role === t.call || slotOf(role) < slotOf(t.call)) return INVALID_MOVE;
    G.hijack = { role, by: playerID, used: [...t.turn.used] };
    G.log.push({ kind: 'hijackSet', player: playerID });
    callFrom(G, random, ctx.playOrder, G.roleDeck.indexOf(t.call) + 1);
  }),

  spyLook: serverMove(({ G, ctx, playerID }, target) => {
    const t = myTurn(G, playerID);
    if (!t || t.call !== ROLE.corporateSpy || !canUse(t, 'ability') || !liveOther(G, ctx.playOrder, playerID, target)) {
      return INVALID_MOVE;
    }
    if (t.turn.spyTarget !== null || (G.hands[target]?.length ?? 0) === 0) return INVALID_MOVE; // one look, one hand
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

  // Star-Scout, on top of the normal gather: 4 Credits or 4 cards, and no building this turn.
  scout: serverMove(({ G, playerID }, how) => {
    const t = myTurn(G, playerID);
    const me = G.players[playerID];
    const hand = G.hands[playerID];
    if (!t || !me || !hand || t.call !== ROLE.starScout || !t.turn.gathered || !canUse(t, 'ability') || (how !== 'credits' && how !== 'cards')) {
      return INVALID_MOVE;
    }
    if (how === 'credits') me.credits += STAR_SCOUT_GAIN;
    else hand.push(...draw(G, STAR_SCOUT_GAIN));
    t.turn.used.push('ability');
    G.log.push({ kind: 'scouted', player: playerID, how });
  }),

  exchange: serverMove(({ G, ctx, playerID }, mineIndex, target, theirIndex) => {
    const t = myTurn(G, playerID);
    const me = G.players[playerID];
    if (!t || !me || t.call !== ROLE.envoy || !t.turn.gathered || !canUse(t, 'ability') || !liveOther(G, ctx.playOrder, playerID, target)) {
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
    const price = exchangeCost(
      mine, theirs, them.station, isMarked(me.station, mineIndex, me.marks), isMarked(them.station, theirIndex, them.marks),
    );
    if (me.credits < price) return INVALID_MOVE;
    me.credits -= price;
    them.credits += price;
    me.marks = marksWithout(me.station, mineIndex, me.marks);
    them.marks = marksWithout(them.station, theirIndex, them.marks);
    // The round Anomaly Zone was built in travels with the card.
    if (mine === 'anomalyZone' || theirs === 'anomalyZone') {
      [me.anomalyRound, them.anomalyRound] = [them.anomalyRound, me.anomalyRound];
    }
    me.station[mineIndex] = theirs;
    them.station[theirIndex] = mine;
    t.turn.used.push('ability');
    G.log.push({ kind: 'exchanged', player: playerID, target, mine, theirs, paid: price });
    // A Megastructure changing hands can finish either station.
    markComplete(G, playerID);
    markComplete(G, target);
  }),

  holoUpgrade: serverMove(({ G, playerID }, sectors) => {
    const t = myTurn(G, playerID);
    const me = G.players[playerID];
    if (!t || !me || t.call !== ROLE.holoDesigner || !canUse(t, 'ability')) return INVALID_MOVE;
    if (!isIndexList(sectors, me.station.length) || sectors.length === 0 || sectors.length > HOLO_MAX_MARKS) return INVALID_MOVE;
    const ids = sectors.flatMap((i) => me.station[i] ?? []);
    if (sectors.some((i) => isMarked(me.station, i, me.marks)) || me.credits < ids.length) {
      return INVALID_MOVE;
    }
    me.credits -= ids.length;
    me.marks.push(...ids);
    t.turn.used.push('ability');
    G.log.push({ kind: 'upgraded', player: playerID, count: ids.length });
  }),
};

