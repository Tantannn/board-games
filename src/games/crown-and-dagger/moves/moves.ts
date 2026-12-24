import { INVALID_MOVE } from 'boardgame.io/core';
import { ACTION_IDS, ACTIONS, ROLES, type ActionId, type Role } from '../constants';
import {
  continueThen, holds, loseInfluence, payTreasury, proceedAction, refundCost, proveClaim, resolveAction, revealCard, endTurn,
} from '../flow/flow';
import { aliveCount, canBlockWith, legalDeclare, nobleOf, othersAlive } from '../rules/ruleLogic';
import { isIndex, serverMove, type MoveFn } from './guards';

const asAction = (x: unknown): ActionId | null => ACTION_IDS.find((a) => a === x) ?? null;
const asRole = (x: unknown): Role | null => ROLES.find((r) => r === x) ?? null;

const declare: MoveFn = ({ G, playerID, random }, rawAction, rawTarget) => {
  const action = asAction(rawAction);
  const target = typeof rawTarget === 'string' ? rawTarget : null;
  if (G.stage.kind !== 'declare' || G.stage.actor !== playerID || action === null) return INVALID_MOVE;
  if (!legalDeclare(G, playerID, action, target)) return INVALID_MOVE;
  const def = ACTIONS[action];
  if (def.cost > 0) payTreasury(G, playerID, def.cost);
  G.log.push({ kind: 'act', player: playerID, action, target });
  if (def.claim === null && def.blockedBy.length === 0) return resolveAction(G, playerID, action, target, random);
  if (def.claim === null) return proceedAction(G, playerID, action, target, random);
  G.stage = { kind: 'challengeAction', actor: playerID, action, target, pending: othersAlive(G, playerID) };
  return undefined;
};

const challenge: MoveFn = ({ G, playerID, random }) => {
  const s = G.stage;
  if (s.kind === 'challengeAction' && s.pending.includes(playerID)) {
    const role = ACTIONS[s.action].claim as Role;
    G.log.push({ kind: 'challenge', challenger: playerID, claimant: s.actor, role });
    if (holds(G, s.actor, role)) {
      proveClaim(G, s.actor, role, random);
      return loseInfluence(G, playerID, { k: 'proceed', actor: s.actor, action: s.action, target: s.target }, random);
    }
    G.log.push({ kind: 'bluff', player: s.actor, role });
    const refund = ACTIONS[s.action].cost;
    if (refund > 0) {
      refundCost(G, s.actor, refund);
      G.log.push({ kind: 'refund', player: s.actor, n: refund });
    }
    return loseInfluence(G, s.actor, { k: 'turnEnd', actor: s.actor }, random);
  }
  if (s.kind === 'challengeBlock' && s.pending.includes(playerID)) {
    G.log.push({ kind: 'challenge', challenger: playerID, claimant: s.blocker, role: s.claim });
    if (holds(G, s.blocker, s.claim)) {
      proveClaim(G, s.blocker, s.claim, random);
      return loseInfluence(G, playerID, { k: 'turnEnd', actor: s.actor }, random);
    }
    G.log.push({ kind: 'bluff', player: s.blocker, role: s.claim });
    return loseInfluence(G, s.blocker, { k: 'resolve', actor: s.actor, action: s.action, target: s.target }, random);
  }
  return INVALID_MOVE;
};

const pass: MoveFn = ({ G, playerID, random }) => {
  const s = G.stage;
  if (s.kind !== 'challengeAction' && s.kind !== 'block' && s.kind !== 'challengeBlock') return INVALID_MOVE;
  if (!s.pending.includes(playerID)) return INVALID_MOVE;
  s.pending = s.pending.filter((id) => id !== playerID);
  if (s.pending.length > 0) return undefined;
  if (s.kind === 'challengeAction') return proceedAction(G, s.actor, s.action, s.target, random);
  if (s.kind === 'block') return resolveAction(G, s.actor, s.action, s.target, random);
  G.log.push({ kind: 'blockStands', player: s.blocker });
  return endTurn(G, s.actor);
};

const block: MoveFn = ({ G, playerID }, rawRole) => {
  const s = G.stage;
  const role = asRole(rawRole);
  if (s.kind !== 'block' || role === null || !s.pending.includes(playerID) || !canBlockWith(s.action, role)) return INVALID_MOVE;
  G.log.push({ kind: 'block', player: playerID, role });
  G.stage = {
    kind: 'challengeBlock', actor: s.actor, action: s.action, target: s.target,
    blocker: playerID, claim: role, pending: othersAlive(G, playerID),
  };
  return undefined;
};

const lose: MoveFn = ({ G, playerID, random }, rawIndex) => {
  const s = G.stage;
  const card = s.kind === 'lose' ? nobleOf(G, s.who).cards[Number(rawIndex)] : undefined;
  if (s.kind !== 'lose' || s.who !== playerID || !isIndex(rawIndex, nobleOf(G, playerID).cards.length) || !card || card.revealed) {
    return INVALID_MOVE;
  }
  revealCard(G, playerID, rawIndex);
  return continueThen(G, s.then, random);
};

const exchange: MoveFn = ({ G, playerID, random }, rawKeep) => {
  const s = G.stage;
  if (s.kind !== 'exchange' || s.actor !== playerID || !Array.isArray(rawKeep)) return INVALID_MOVE;
  const me = nobleOf(G, playerID);
  const open = me.cards.filter((c) => !c.revealed);
  const pool = [...open.map((c) => c.role), ...s.drawn];
  const keep = rawKeep as unknown[];
  const unique = new Set(keep);
  if (keep.length !== aliveCount(me) || unique.size !== keep.length || !keep.every((i) => isIndex(i, pool.length))) return INVALID_MOVE;
  const kept = keep.map((i) => pool[i as number] as Role);
  open.forEach((c, i) => { c.role = kept[i] as Role; });
  G.deck.push(...pool.filter((_, i) => !unique.has(i)));
  G.deck = random.Shuffle(G.deck);
  return endTurn(G, playerID);
};

export const crownMoves = {
  declare: serverMove(declare),
  challenge: serverMove(challenge),
  pass: serverMove(pass),
  block: serverMove(block),
  lose: serverMove(lose),
  exchange: serverMove(exchange),
};
