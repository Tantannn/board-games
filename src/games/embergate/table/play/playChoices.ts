import { PIPS, ambitionsOf, type AmbId } from '../../constants';
import { hasPerk } from '../../rules/perks';
import { canDeclare } from '../../rules/declareLogic';
import type { ActionCard, EmbergateView, Mode } from '../../types';

export const pipsOf = (c: ActionCard): number => PIPS[c.suit][c.rank - 1] ?? 1;

/** Modes a card may be played in right now (the server re-checks everything). */
export const modesFor = (G: EmbergateView, card: ActionCard): Mode[] => {
  const r = G.round;
  if (!r) return [];
  if (r.leadSuit === null) return ['lead'];
  const modes: Mode[] = ['copy'];
  if (card.suit === r.leadSuit && card.rank > r.leadRank) modes.unshift('surpass');
  if (card.suit !== r.leadSuit) modes.push('pivot');
  return modes;
};

/** The holder of the Initiative may give it away instead of leading. */
export const canPassInitiative = (G: EmbergateView, me: string): boolean =>
  G.phase === 'play' && G.actor === me && G.initiative === me && G.round?.leadSuit === null;

/** 2 players: the one without the Initiative may swap their hand once, before any card is played. */
export const canMulligan = (G: EmbergateView, me: string): boolean =>
  G.mulligan && G.phase === 'play' && G.initiative !== me && G.round?.played.length === 0;

/** Seizing: once a round, never by the holder of the Initiative, and it costs a second card. */
export const canSeizeNow = (G: EmbergateView, me: string): boolean =>
  G.phase === 'play' && G.actor === me && G.initiative !== me && G.round?.seized === null && G.myHand.length > 1;

/** Ambitions the card can declare in this mode: any lead; a Surpass or Pivot only with Galactic Bards, once a round. */
export const declarable = (G: EmbergateView, me: string, card: ActionCard, mode: Mode): AmbId[] => {
  if (!canDeclare(G, me)) return [];
  const bards = (mode === 'surpass' || mode === 'pivot') && hasPerk(G, me, 'BC25') && G.round !== null && !G.round.declared;
  return mode === 'lead' || bards ? [...ambitionsOf(card.rank)] : [];
};
