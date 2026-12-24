import { useState } from 'react';
import { NEEDS_OPPONENT, type CardId } from '../../constants';
import { countessForced, targetable } from '../../rules/effects';
import type { SealedMoves, SealedView } from '../../types';

/** One pending play: which card, then its target and guess. Shared by the hand and the play bar. */
export const usePlayChoice = (G: SealedView, me: string) => {
  const [index, setIndex] = useState<number | null>(null);
  const [target, setTarget] = useState<string | null>(null);
  const [guess, setGuess] = useState<CardId | null>(null);

  const hand = G.myHand;
  const stage = G.stage;
  const mine = stage.kind === 'turn' && stage.actor === me && hand.length === 2;
  const forced = mine && countessForced(hand);
  const card = index === null ? null : (hand[index] ?? null);
  const open = card === null ? [] : targetable(G, me);
  const isPrince = card === 'prince';
  const needsOpp = card !== null && (NEEDS_OPPONENT as readonly CardId[]).includes(card);
  const choosing = needsOpp || isPrince;
  const noOne = choosing && open.length === 0;
  const targets = isPrince ? [...open, me] : open;
  const ready = card !== null && (noOne && !isPrince
    || (isPrince ? target !== null || noOne : !needsOpp || (target !== null && (card !== 'guard' || guess !== null))));
  const fallback = isPrince ? me : undefined;
  const playTarget = noOne ? fallback : (target ?? undefined);

  const reset = () => { setIndex(null); setTarget(null); setGuess(null); };
  const choose = (i: number) => { if (index === i) { reset(); return; } setIndex(i); setTarget(null); setGuess(null); };
  const play = (moves: SealedMoves) => {
    if (index === null || card === null) return;
    moves.play(index, playTarget, guess ?? undefined);
    reset();
  };

  const pickTarget = (id: string | null) => { setTarget(id); setGuess(null); };
  const toggleTarget = (id: string) => pickTarget(target === id ? null : id);
  const toggleGuess = (c: CardId) => setGuess(guess === c ? null : c);

  return { index, target, guess, setTarget: pickTarget, toggleTarget, toggleGuess, choose, reset, play, card, mine, forced, isPrince, choosing, noOne, targets, ready };
};

export type PlayChoice = ReturnType<typeof usePlayChoice>;
