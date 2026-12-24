import { INVALID_MOVE } from 'boardgame.io/core';
import { AMBS, HAND, PIPS, ambitionsOf, type AmbId } from '../constants';
import { beginRound, endChapter } from '../flow/chapter';
import { finishTurn, startTurn } from '../flow/turn';
import { declareAmbition, type DeclareExtra } from '../rules/declareLogic';
import { isRecord, isRes, say } from '../rules/helpers';
import { hasPerk } from '../rules/perks';
import type { ActionCard, EmbergateState, Mode } from '../types';
import { isIndex, serverMove, type MoveFn } from './guards';

const MODES: readonly Mode[] = ['lead', 'surpass', 'copy', 'pivot'];

const pipsFor = (card: ActionCard, mode: Mode): number => {
  if (mode === 'copy' || mode === 'pivot') return 1;
  return PIPS[card.suit][card.rank - 1] ?? 1;
};

const declareFor = (G: EmbergateState, pid: string, card: ActionCard, mode: Mode, opts: Record<string, unknown>): boolean | null => {
  const amb = opts.declare;
  if (amb === undefined) return null;
  const r = G.round;
  const bards = mode !== 'lead' && hasPerk(G, pid, 'BC25') && r !== null && !r.declared;
  if (mode !== 'lead' && !(bards && (mode === 'surpass' || mode === 'pivot'))) return false;
  if (!AMBS.some((a) => a === amb) || !ambitionsOf(card.rank).includes(amb as AmbId)) return false;
  const extra: DeclareExtra = {
    ...(typeof opts.give === 'string' ? { give: opts.give } : {}),
    ...(isRes(opts.gain) ? { gain: opts.gain } : {}),
    ...(typeof opts.peek === 'string' ? { peek: opts.peek } : {}),
    ...(Array.isArray(opts.influence) ? { influence: (opts.influence as unknown[]).filter((x): x is number => typeof x === 'number') } : {}),
  };
  return declareAmbition(G, pid, amb as AmbId, extra);
};

const playCard: MoveFn = ({ G, ctx, random, playerID }, rawIdx, rawMode, rawOpts) => {
  const r = G.round;
  const hand = G.hands[playerID];
  if (G.phase !== 'play' || G.actor !== playerID || !r || !hand || !isIndex(rawIdx, hand.length)) return INVALID_MOVE;
  const mode = MODES.find((m) => m === rawMode);
  const card = hand[rawIdx];
  const opts = isRecord(rawOpts) ? rawOpts : {};
  const isLead = r.leadSuit === null;
  if (!mode || !card || (mode === 'lead') !== isLead) return INVALID_MOVE;
  if (!isLead && r.leadSuit !== null) {
    if (mode === 'surpass' && (card.suit !== r.leadSuit || card.rank <= r.leadRank)) return INVALID_MOVE;
    if (mode === 'pivot' && card.suit === r.leadSuit) return INVALID_MOVE;
  }
  const seizeIdx = opts.seize;
  let extra: ActionCard | undefined;
  if (seizeIdx !== undefined) {
    if (r.seized !== null || G.initiative === playerID || !isIndex(seizeIdx, hand.length) || seizeIdx === rawIdx) return INVALID_MOVE;
    extra = hand[seizeIdx];
  }
  const faceUp = mode !== 'copy';
  const rank7 = mode === 'surpass' && card.rank === 7 && G.initiative !== playerID;
  const seized = (extra !== undefined || rank7) && r.seized === null;
  const declared = declareFor(G, playerID, card, mode, opts);
  if (declared === false) return INVALID_MOVE;

  const gone = [rawIdx, ...(seizeIdx === undefined ? [] : [seizeIdx as number])].sort((a, b) => b - a);
  for (const i of gone) hand.splice(i, 1);
  r.played.push({ player: playerID, mode, card, faceUp, seized });
  if (extra) r.extras.push(extra);
  if (seized) r.seized = playerID;
  say(G, 'play', playerID, { mode, suit: faceUp ? card.suit : 'hidden', rank: faceUp ? card.rank : 0, seize: seized ? 1 : 0 });

  if (isLead) {
    r.leadSuit = card.suit;
    G.passes = 0;
    const zero = declared === true && !(hasPerk(G, playerID, 'BC18') && (opts.declare === 'curator' || opts.declare === 'seer'));
    r.leadRank = zero ? 0 : card.rank;
    const order = ctx.playOrder;
    const at = order.indexOf(playerID);
    r.queue = order.map((_, i) => order[(at + 1 + i) % order.length] as string).filter((id) => id !== playerID && (G.hands[id]?.length ?? 0) > 0);
  } else if (mode === 'surpass' && (r.best === null || card.rank > r.best.rank)) {
    r.best = { player: playerID, rank: card.rank };
  }
  const suit = mode === 'pivot' ? card.suit : (r.leadSuit ?? card.suit);
  startTurn(G, playerID, mode, suit, pipsFor(card, mode));
  void random;
};

const endTurn: MoveFn = ({ G, random, playerID }) => {
  if (G.phase !== 'act' || G.actor !== playerID) return INVALID_MOVE;
  finishTurn(G, random);
};

/** Pass the Initiative: it goes to the next player with cards and the round ends. All passing in a row ends the chapter. */
const pass: MoveFn = ({ G, random, playerID }) => {
  const r = G.round;
  if (G.phase !== 'play' || G.actor !== playerID || !r || r.leadSuit !== null || G.initiative !== playerID) return INVALID_MOVE;
  const order = Object.keys(G.p);
  const holders = order.filter((id) => (G.hands[id]?.length ?? 0) > 0);
  G.passes += 1;
  say(G, 'pass', playerID, {});
  if (G.passes >= holders.length) {
    for (const id of order) { G.discard.push(...(G.hands[id] ?? [])); G.hands[id] = []; }
    endChapter(G, random);
    return;
  }
  beginRound(G, order[(order.indexOf(playerID) + 1) % order.length] ?? playerID);
};

/** 2 players: before anything is played, the player without the Initiative may swap their hand for a fresh one. */
const mulligan: MoveFn = ({ G, random, playerID }) => {
  const hand = G.hands[playerID];
  const r = G.round;
  if (!G.mulligan || !hand || !r || r.played.length > 0 || G.phase !== 'play' || G.initiative === playerID) return INVALID_MOVE;
  const fresh = G.discard.splice(G.discard.length - HAND, HAND);
  G.discard = random.Shuffle([...G.discard, ...hand]);
  G.hands[playerID] = fresh;
  G.mulligan = false;
  say(G, 'mulligan', playerID, {});
};

export const playMoves = { playCard: serverMove(playCard), endTurn: serverMove(endTurn), pass: serverMove(pass), mulligan: serverMove(mulligan) };
