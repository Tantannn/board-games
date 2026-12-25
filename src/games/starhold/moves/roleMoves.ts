import { INVALID_MOVE } from 'boardgame.io/core';
import { ROLE, slotOf } from '../constants';
import { draw } from '../flow/deck';
import { activeSeats } from '../flow/seats';
import { destroyCost, hasSector, isComplete, marksWithout } from '../sectors/sectorLogic';
import type { StarholdState } from '../types';
import { canUse, inDeck, isIndex, isIndexList, isRole, myTurn, removeAt, serverMove, shielded } from './guards';

const sectorOf = (G: StarholdState, target: unknown, index: unknown) => {
  const station = typeof target === 'string' ? G.players[target]?.station : undefined;
  return station && isIndex(index, station.length) ? station : null;
};

/** A destroyed sector goes to the bottom of the deck, its gold token to the Bank. */
const loseSector = (G: StarholdState, owner: string, index: number): void => {
  const p = G.players[owner];
  if (!p) return;
  p.marks = marksWithout(p.station, index, p.marks);
  G.deck.push(...removeAt(p.station, [index]));
};

export const roleMoves = {
  eliminate: serverMove(({ G, playerID }, role) => {
    const t = myTurn(G, playerID);
    if (!t || t.call !== ROLE.eliminator || !canUse(t, 'ability') || !isRole(role) || !inDeck(G, role) || slotOf(role) === 1) {
      return INVALID_MOVE;
    }
    G.eliminated = role;
    t.turn.used.push('ability');
    G.log.push({ kind: 'eliminated', role, by: playerID });
  }),

  hack: serverMove(({ G, playerID }, role) => {
    const t = myTurn(G, playerID);
    if (!t || t.call !== ROLE.hacker || !canUse(t, 'ability') || !isRole(role)) return INVALID_MOVE;
    if (!inDeck(G, role) || slotOf(role) <= 2 || role === G.eliminated) return INVALID_MOVE;
    G.hacked = { role, by: playerID };
    t.turn.used.push('ability');
    G.log.push({ kind: 'hackSet', player: playerID });
  }),

  brokerSwap: serverMove(({ G, ctx, playerID }, target) => {
    const t = myTurn(G, playerID);
    if (!t || t.call !== ROLE.dataBroker || !canUse(t, 'ability') || typeof target !== 'string') return INVALID_MOVE;
    const mine = G.hands[playerID];
    const theirs = G.hands[target];
    if (!mine || !theirs || target === playerID || !activeSeats(G, ctx.playOrder).includes(target)) return INVALID_MOVE;
    G.hands[playerID] = theirs;
    G.hands[target] = mine;
    t.turn.used.push('ability');
    G.log.push({ kind: 'swapped', player: playerID, target });
  }),

  brokerRedraw: serverMove(({ G, playerID }, cards) => {
    const t = myTurn(G, playerID);
    const hand = G.hands[playerID];
    if (!t || !hand || t.call !== ROLE.dataBroker || !canUse(t, 'ability')) return INVALID_MOVE;
    if (!isIndexList(cards, hand.length) || cards.length === 0) return INVALID_MOVE;
    const dropped = removeAt(hand, cards);
    G.deck.push(...dropped);
    hand.push(...draw(G, dropped.length));
    t.turn.used.push('ability');
    G.log.push({ kind: 'redrew', player: playerID, count: dropped.length });
  }),

  // End-of-turn ability: only after gathering, and `buildClosed` bars building afterwards.
  destroy: serverMove(({ G, playerID }, target, index) => {
    const t = myTurn(G, playerID);
    const me = G.players[playerID];
    const station = sectorOf(G, target, index);
    if (!t || !me || !station || typeof target !== 'string' || typeof index !== 'number') return INVALID_MOVE;
    if (t.call !== ROLE.warmonger || !t.turn.gathered || !canUse(t, 'ability') || G.left.includes(target)) return INVALID_MOVE;
    const sector = station[index];
    if (!sector || sector === 'bunkerVault' || isComplete(station, G.goal)) return INVALID_MOVE;
    if (target !== playerID && shielded(G, target)) return INVALID_MOVE;
    const cost = destroyCost(station, index, G.players[target]?.marks);
    if (me.credits < cost) return INVALID_MOVE;
    me.credits -= cost;
    loseSector(G, target, index);
    t.turn.used.push('ability');
    G.log.push({ kind: 'destroyed', by: playerID, target, sector, via: 'warmonger' });
  }),

  // Orbital Cannon: sacrifice it to destroy any other sector; ignores shields and station limits.
  fireCannon: serverMove(({ G, playerID }, target, index) => {
    const t = myTurn(G, playerID);
    const me = G.players[playerID];
    const station = sectorOf(G, target, index);
    if (!t || !me || !station || typeof target !== 'string' || typeof index !== 'number') return INVALID_MOVE;
    const sector = station[index];
    if (!sector || sector === 'orbitalCannon' || !hasSector(me.station, 'orbitalCannon') || G.left.includes(target)) {
      return INVALID_MOVE;
    }
    loseSector(G, target, index);
    loseSector(G, playerID, me.station.indexOf('orbitalCannon'));
    G.log.push({ kind: 'destroyed', by: playerID, target, sector, via: 'cannon' });
  }),
};
