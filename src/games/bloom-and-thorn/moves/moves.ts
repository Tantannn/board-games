import { INVALID_MOVE } from 'boardgame.io/core';
import { finishDiscard, flipDisc, nextRound, startFlip } from '../flow/flow';
import { activeIds, canFlip, gardenerOf, nextActive, topDownIndex, totalOnMats } from '../rules/ruleLogic';
import type { Disc } from '../constants';
import type { BloomState } from '../types';
import { asDisc, serverMove, type MoveFn } from './guards';

const layDisc = (G: BloomState, who: string, kind: Disc): boolean => {
  const g = gardenerOf(G, who);
  const at = g.hand.indexOf(kind);
  if (at < 0) return false;
  g.hand.splice(at, 1);
  g.stack.push({ kind, up: false });
  G.log.push({ kind: 'place', player: who });
  return true;
};

const place: MoveFn = ({ G, playerID }, rawKind) => {
  const kind = asDisc(rawKind);
  const s = G.stage;
  if (kind === null) return INVALID_MOVE;
  if (s.kind === 'place') {
    if (!s.pending.includes(playerID) || (playerID === s.first && s.pending.length > 1)) return INVALID_MOVE;
    if (!layDisc(G, playerID, kind)) return INVALID_MOVE;
    s.pending = s.pending.filter((id) => id !== playerID);
    if (s.pending.length === 0) G.stage = { kind: 'turn', actor: s.first };
    return undefined;
  }
  if (s.kind !== 'turn' || s.actor !== playerID || !layDisc(G, playerID, kind)) return INVALID_MOVE;
  G.stage = { kind: 'turn', actor: nextActive(G, playerID, false) };
  return undefined;
};

const bid: MoveFn = ({ G, playerID }, rawN) => {
  const s = G.stage;
  const total = totalOnMats(G);
  if (typeof rawN !== 'number' || !Number.isInteger(rawN) || rawN < 1 || rawN > total) return INVALID_MOVE;
  if (s.kind === 'turn' && s.actor === playerID) {
    G.log.push({ kind: 'open', player: playerID, bid: rawN });
  } else if (s.kind === 'bidding' && s.actor === playerID && rawN > s.bid) {
    G.log.push({ kind: 'raise', player: playerID, bid: rawN });
  } else {
    return INVALID_MOVE;
  }
  if (rawN === total) return startFlip(G, playerID, rawN);
  G.stage = { kind: 'bidding', actor: nextActive(G, playerID, true), bid: rawN, bidder: playerID };
  return undefined;
};

const pass: MoveFn = ({ G, playerID }) => {
  const s = G.stage;
  if (s.kind !== 'bidding' || s.actor !== playerID) return INVALID_MOVE;
  gardenerOf(G, playerID).passed = true;
  G.log.push({ kind: 'pass', player: playerID });
  const stillIn = activeIds(G).filter((id) => !gardenerOf(G, id).passed);
  if (stillIn.length === 1) return startFlip(G, s.bidder, s.bid);
  s.actor = nextActive(G, playerID, true);
  return undefined;
};

const flip: MoveFn = ({ G, playerID, random }, rawOwner) => {
  const s = G.stage;
  if (s.kind !== 'flip' || s.challenger !== playerID || typeof rawOwner !== 'string' || !canFlip(G, playerID, rawOwner)) {
    return INVALID_MOVE;
  }
  return flipDisc(G, playerID, rawOwner, topDownIndex(gardenerOf(G, rawOwner)), random);
};

const discard: MoveFn = ({ G, playerID }, rawKind) => {
  const kind = asDisc(rawKind);
  const s = G.stage;
  if (s.kind !== 'discard' || s.who !== playerID || kind === null || !gardenerOf(G, playerID).hand.includes(kind)) {
    return INVALID_MOVE;
  }
  return finishDiscard(G, playerID, kind);
};

const chooseFirst: MoveFn = ({ G, playerID }, rawId) => {
  const s = G.stage;
  if (s.kind !== 'chooseFirst' || s.who !== playerID || typeof rawId !== 'string' || !activeIds(G).includes(rawId)) {
    return INVALID_MOVE;
  }
  return nextRound(G, rawId);
};

export const bloomMoves = {
  place: serverMove(place),
  bid: serverMove(bid),
  pass: serverMove(pass),
  flip: serverMove(flip),
  discard: serverMove(discard),
  chooseFirst: serverMove(chooseFirst),
};
