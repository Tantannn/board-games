import { PIPS, ambitionsOf, type AmbId } from '../../constants';
import { hasPerk } from '../../rules/perks';
import { nextMarkerValue } from '../../rules/scoreLogic';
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

/** Ambitions the card can declare in this mode: any lead; a Surpass or Pivot only with Galactic Bards, once a round. */
export const declarable = (G: EmbergateView, me: string, card: ActionCard, mode: Mode): AmbId[] => {
  if (nextMarkerValue(G as never) === null) return [];
  const bards = (mode === 'surpass' || mode === 'pivot') && hasPerk(G, me, 'BC25') && G.round !== null && !G.round.declared;
  return mode === 'lead' || bards ? [...ambitionsOf(card.rank)] : [];
};
