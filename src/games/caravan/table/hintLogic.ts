import { doNow, WAIT, type Hint } from '@/ui';
import { MARKET_MAX } from '../constants';
import { t } from '../messages';
import { planSetback } from '../setbacks/setbackLogic';
import type { CaravanView, Stage } from '../types';

const turnHint = (G: CaravanView, me: string): Hint => {
  const ring = t('act.ring');
  const main = G.market.length >= MARKET_MAX || G.bagSize === 0
    ? t('hint.ringOnly', { ring })
    : t('hint.turn', { draw: t('act.draw'), ring });
  const hasBroker = (G.tableau[me] ?? []).includes('broker');
  return doNow(hasBroker ? `${main} ${t('hint.broker')}` : main, ['draw', 'ring'], 'broker');
};

const auctionHint = (G: CaravanView, me: string, s: Extract<Stage, { kind: 'auction' }>): Hint => {
  if (s.order[s.step] !== me) return WAIT;
  const high = s.high?.seal ?? 0;
  const pass = t('bid.pass');
  if (s.voluntary && s.high === null && s.trigger === me) return doNow(t('hint.mustBid'), 'seal', 'bid');
  if (!(G.up[me] ?? []).some((n) => n > high)) return doNow(t('hint.passOnly', { high, pass }), 'pass');
  return doNow(t('hint.bid', { high, pass }), ['seal', 'pass'], 'bid');
};

/** What this trader should do now. */
export const hintFor = (G: CaravanView, me: string): Hint | null => {
  const s = G.stage;
  if (G.score[me] === undefined) return null;

  switch (s.kind) {
    case 'over': return null;
    case 'turn': return s.actor === me ? turnHint(G, me) : WAIT;
    case 'auction': return auctionHint(G, me, s);
    case 'setback': {
      const head = s.queue[0];
      const plan = s.actor === me && head !== undefined ? planSetback(head, G.tableau[me] ?? []) : null;
      if (plan?.kind !== 'choose') return WAIT;
      return doNow(t('hint.setback', { n: plan.count, confirm: t('sb.confirm') }), 'discard', 'discardOk');
    }
  }
};
