import { doNow, WAIT, type Hint } from '@/ui';
import { t } from '../messages';
import type { ReliquaryView } from '../types';

const bidHint = (cash: number, high: number): Hint => {
  const pass = t('pass');
  if (cash <= high) return doNow(t('hint.passOnly', { pass }), 'pass');
  return doNow(t('hint.bid', { bid: t('bid'), pass }), ['amount', 'pass']);
};

/** What this curator should do now. */
export const hintFor = (G: ReliquaryView, me: string): Hint | null => {
  const s = G.stage;
  if (G.cash[me] === undefined || s.kind === 'over') return null;

  const cash = G.cash[me] ?? 0;
  const confirm = t('markConfirm');
  switch (s.kind) {
    case 'play': return s.actor === me ? doNow(t('hint.play', { confirm }), 'card', 'confirm') : WAIT;
    case 'pairing':
      return s.queue[0] === me ? doNow(t('hint.pair', { confirm, none: t('pairPass') }), ['card', 'pass'], 'confirm') : WAIT;
    case 'open':
      return s.high?.player === me || s.passed.includes(me) ? WAIT : bidHint(cash, s.high?.amount ?? 0);
    case 'single': return s.queue[0] === me ? bidHint(cash, s.high?.amount ?? 0) : WAIT;
    case 'sealed': return s.waiting.includes(me) ? doNow(t('hint.sealed', { seal: t('seal') }), 'amount') : WAIT;
    case 'price': return s.seller === me ? doNow(t('hint.price', { set: t('setPrice') }), 'amount') : WAIT;
    case 'offer': {
      if (s.queue[0] !== me) return WAIT;
      if (cash < s.price) return doNow(t('hint.passOnly', { pass: t('pass') }), 'pass');
      return doNow(t('hint.offer', { n: s.price, buy: t('buy'), pass: t('pass') }), ['buy', 'pass']);
    }
  }
};
