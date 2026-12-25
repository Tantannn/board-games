import { doNow, WAIT, type Hint } from '@/ui';
import { NIGHTS } from '../constants';
import { t } from '../messages';
import { dealParticipants } from '../trading/offers/tradeLogic';
import type { NightMarketView, Stall } from '../types';

export const emptyPlotsOf = (stalls: readonly Stall[], me: string): number[] =>
  stalls.flatMap((s, i) => (s.owner === me && s.vendor === null ? [i] : []));

/** Someone asked me directly; open offers to everyone do not count, they can stay unanswered. */
const mustAnswer = (G: NightMarketView, me: string): boolean =>
  G.offers.some((o) => o.to === me)
  || G.deals.some((d) => dealParticipants(d.legs).includes(me) && !d.accepted.includes(me));

const tradeHint = (G: NightMarketView, me: string): Hint => {
  if (mustAnswer(G, me)) return doNow(t('hint.answer', { accept: t('accept'), decline: t('decline') }), 'respond');
  if (G.ready.includes(me)) return WAIT;
  return doNow(t('hint.trade', { offer: t('newOffer'), send: t('sendOffer'), done: t('done.trade') }), ['offerTo', 'done'], 'send');
};

const placeHint = (G: NightMarketView, me: string): Hint => {
  if (G.placeOrder[G.placing] !== me) return WAIT;
  const done = t('done.place');
  const canPlace = (G.players[me]?.vendors.length ?? 0) > 0 && emptyPlotsOf(G.stalls, me).length > 0;
  return canPlace ? doNow(t('hint.place', { done }), 'tile', 'lot') : doNow(t('hint.placeDone', { done }), 'donePlacing');
};

/** What this vendor should do now. */
export const hintFor = (G: NightMarketView, me: string): Hint | null => {
  if (G.players[me] === undefined || G.left.includes(me) || G.night > NIGHTS) return null;

  switch (G.stage) {
    case 'claim': return G.myPicks === null ? doNow(t('hint.claim', { n: G.keepCount, keep: t('claimConfirm') }), 'deed', 'keep') : WAIT;
    case 'draw': return G.drawOrder[G.drawing] === me ? doNow(t('hint.draw'), 'draw') : WAIT;
    case 'trade': return tradeHint(G, me);
    case 'place': return placeHint(G, me);
  }
};
