import { INVALID_MOVE } from 'boardgame.io/core';
import { PEEK_SEC, TIME_UP_SKEW_MS } from '../constants';
import { advance, finish, startNight, startVote } from '../flow/flow';
import { applyAction } from '../rules/nightLogic';
import { asAction, secretMove, type MoveFn } from './guards';

/** Idempotent (set, not toggle): "I saw my card" before the night, "vote now" during the day. */
const setReady: MoveFn = ({ G, playerID, random }, ready) => {
  const s = G.stage;
  if (typeof ready !== 'boolean' || (s.kind !== 'peek' && s.kind !== 'day')) return INVALID_MOVE;
  s.ready = s.ready.filter((id) => id !== playerID);
  if (ready) s.ready.push(playerID);
  if (s.kind === 'peek' && ready) s.endsAt ??= Date.now() + PEEK_SEC * 1000;
  if (s.ready.length < G.order.length) return undefined;
  if (s.kind === 'peek') return startNight(G, random, Date.now());
  return startVote(G, Date.now());
};

// Acting never ends the step early: only the clock does, so nobody can tell that someone was awake.
const act: MoveFn = ({ G, playerID }, rawAction) => {
  const action = asAction(rawAction);
  return action !== null && applyAction(G, playerID, action) ? undefined : INVALID_MOVE;
};

/** A vote may change until everyone has voted. */
const vote: MoveFn = ({ G, playerID }, target) => {
  const s = G.stage;
  if (s.kind !== 'vote' || typeof target !== 'string' || target === playerID || !G.order.includes(target)) return INVALID_MOVE;
  s.votes[playerID] = target;
  return Object.keys(s.votes).length === G.order.length ? finish(G, s.votes) : undefined;
};

// Any client may call this when its clock shows 0; the server checks the deadline itself.
const timeUp: MoveFn = ({ G, random }) => {
  const s = G.stage;
  const now = Date.now();
  if (s.kind === 'over' || s.endsAt === null || now < s.endsAt - TIME_UP_SKEW_MS) return INVALID_MOVE;
  return advance(G, random, now);
};

export const lightMoves = {
  setReady: secretMove(setReady),
  act: secretMove(act),
  vote: secretMove(vote),
  timeUp: secretMove(timeUp),
};
