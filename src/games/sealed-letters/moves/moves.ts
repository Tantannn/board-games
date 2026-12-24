import { INVALID_MOVE } from 'boardgame.io/core';
import type { CardId } from '../constants';
import { finishTurn, seatOf, startRound } from '../flow/round';
import { legalPlay, resolvePlay, validChoice } from '../rules/effects';
import { isIndex, serverMove, type MoveFn } from './guards';

const play: MoveFn = ({ G, playerID }, rawIndex, rawTarget, rawGuess) => {
  const s = G.stage;
  if (s.kind !== 'turn' || s.actor !== playerID) return INVALID_MOVE;
  const hand = seatOf(G, playerID).hand;
  if (!isIndex(rawIndex, hand.length) || !legalPlay(G, playerID, rawIndex)) return INVALID_MOVE;
  const choice = validChoice(G, playerID, hand[rawIndex] as CardId, rawTarget, rawGuess);
  if (choice === null) return INVALID_MOVE;
  resolvePlay(G, playerID, rawIndex, choice);
  return undefined;
};

const chancellor: MoveFn = ({ G, playerID }, rawKeep, rawBottom) => {
  const s = G.stage;
  if (s.kind !== 'chancellor' || s.actor !== playerID) return INVALID_MOVE;
  const seat = seatOf(G, playerID);
  const n = seat.hand.length;
  if (!isIndex(rawKeep, n) || !Array.isArray(rawBottom)) return INVALID_MOVE;
  const bottom = rawBottom as unknown[];
  const rest = Array.from({ length: n }, (_, i) => i).filter((i) => i !== rawKeep);
  const sorted = [...bottom].sort();
  if (bottom.length !== rest.length || !rest.every((v, i) => sorted[i] === v)) return INVALID_MOVE;
  const cards = [...seat.hand];
  seat.hand = [cards[rawKeep] as CardId];
  for (const i of bottom as number[]) G.deck.unshift(cards[i] as CardId);
  finishTurn(G, playerID);
  return undefined;
};

const nextRound: MoveFn = ({ G, random }) => {
  if (G.stage.kind !== 'roundOver' || G.summary === null) return INVALID_MOVE;
  const winners = G.summary.winners;
  startRound(G, random, winners[random.Die(winners.length) - 1] as string);
  return undefined;
};

export const sealedMoves = {
  play: serverMove(play),
  chancellor: serverMove(chancellor),
  nextRound: serverMove(nextRound),
};
