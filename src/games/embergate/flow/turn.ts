import type { RandomAPI } from 'boardgame.io/dist/types/src/plugins/random/random';
import type { Mode, EmbergateState } from '../types';
import type { Suit } from '../constants';
import { endPrelude } from '../rules/helpers';
import { beginRound, endChapter } from './chapter';

export const startTurn = (G: EmbergateState, actor: string, mode: Mode, suit: Suit, pips: number): void => {
  G.phase = 'act';
  G.actor = actor;
  G.turn = { actor, mode, suit, pips, taxed: [], used: [], acts: 0, pipped: false, weapon: false, built: [], spent: [], secured: [] };
};

const endRound = (G: EmbergateState, random: RandomAPI): void => {
  const r = G.round;
  if (!r) return;
  const next = r.seized ?? r.best?.player ?? r.leader;
  G.peek = {};
  // A Union returns the card it sits beside to its holder's hand instead of the discard pile.
  const kept = new Set(r.unions.map((u) => u.played));
  for (const u of r.unions) {
    const back = r.played[u.played]?.card;
    if (back) G.hands[u.holder]?.push(back);
  }
  G.discard.push(...r.played.filter((_, i) => !kept.has(i)).map((x) => x.card), ...r.extras);
  // Stored first: when every hand is empty this is who leads the next chapter.
  G.initiative = next;
  if (!beginRound(G, next)) endChapter(G, random);
};

/** Ends the acting player's turn and moves to the next follower, or closes the round. */
export const finishTurn = (G: EmbergateState, random: RandomAPI): void => {
  const r = G.round;
  endPrelude(G);
  const actor = G.p[G.actor];
  if (actor) actor.spare = [];
  G.turn = null;
  if (!r) return;
  const next = r.queue.shift();
  if (next === undefined) return endRound(G, random);
  G.actor = next;
  G.phase = 'play';
};
