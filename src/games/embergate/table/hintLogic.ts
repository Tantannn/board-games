import { doNow, WAIT, type Hint } from '@/ui';
import { t } from '../messages';
import type { EmbergateView } from '../types';
import { canMulligan, canPassInitiative } from './play/playChoices';

const playHint = (G: EmbergateView, me: string): Hint => {
  if (canPassInitiative(G, me)) return doNow(t('hint.lead', { lead: t('mode.lead'), pass: t('pass') }), ['hand', 'pass'], 'mode');
  if (G.round?.leadSuit === null) return doNow(t('hint.leadOnly', { lead: t('mode.lead') }), 'hand', 'mode');
  return doNow(t('hint.follow', { surpass: t('mode.surpass'), copy: t('mode.copy'), pivot: t('mode.pivot') }), 'hand', 'mode');
};

/** What this commander should do now. */
export const hintFor = (G: EmbergateView, me: string): Hint | null => {
  if (G.p[me] === undefined || G.phase === 'over') return null;
  if (canMulligan(G, me)) return doNow(t('hint.mulligan', { swap: t('mulligan') }), 'mulligan');
  if (G.actor !== me) return WAIT;
  if (G.phase === 'play') return playHint(G, me);

  const pips = G.turn?.pips ?? 0;
  if (pips === 0) return doNow(t('hint.noPips', { end: t('endTurn') }), 'endTurn');
  return doNow(t('hint.act', { n: pips, go: t('doIt'), end: t('endTurn') }), 'kind', 'run');
};
