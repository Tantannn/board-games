import { doNow, WAIT, type Hint } from '@/ui';
import { t } from '../messages';
import type { BloomView } from '../types';

/** What this gardener should do now. */
export const hintFor = (G: BloomView, me: string): Hint | null => {
  const seat = G.gardeners[me];
  const s = G.stage;
  if (!seat || s.kind === 'over') return null;

  const confirm = t('markConfirm');
  switch (s.kind) {
    case 'place':
      if (!s.pending.includes(me) || (me === s.first && s.pending.length > 1)) return WAIT;
      return doNow(t('hint.place', { confirm }), 'hand', 'confirm');
    case 'turn':
      if (s.actor !== me) return WAIT;
      if (seat.handCount === 0) return doNow(t('hint.mustBid', { bid: t('bid.open') }), 'bid');
      return doNow(t('hint.turn', { confirm, bid: t('bid.open') }), ['hand', 'bid'], 'confirm');
    case 'bidding':
      return s.actor === me ? doNow(t('hint.bidding', { raise: t('bid.raise'), pass: t('bid.pass') }), ['bid', 'pass']) : WAIT;
    case 'flip':
      return s.challenger === me ? doNow(t('hint.flip', { confirm }), 'flip', 'confirm') : WAIT;
    case 'discard':
      return s.who === me ? doNow(t('hint.discard', { confirm }), 'hand', 'confirm') : WAIT;
    case 'chooseFirst':
      return s.who === me ? doNow(t('hint.first', { confirm }), 'first', 'confirm') : WAIT;
  }
};
