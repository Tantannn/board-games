import { doNow, WAIT, type Hint } from '@/ui';
import { t } from '../messages';
import { mustPlace } from '../rules/placeLogic';
import type { CloudportView } from '../types';

/** What this trader should do now. */
export const hintFor = (G: CloudportView, me: string): Hint | null => {
  const s = G.stage;
  if (G.cash[me] === undefined || s.kind === 'over') return null;
  if (s.actor !== me) return WAIT;

  const confirm = t('markConfirm');
  switch (s.kind) {
    case 'auction': return doNow(t('hint.auction', { bid: t('bid'), pass: t('pass') }), ['bid', 'pass']);
    case 'pay': return doNow(t('hint.pay', { n: s.price, mortgage: t('mortgage') }), 'mortgage');
    case 'buy': return doNow(t('hint.buy', { skip: t('skipBuy') }), ['buy', 'skip']);
    case 'load': return doNow(t('hint.load', { sail: t('sail') }), 'cargo', 'sail');
    case 'place': {
      if (mustPlace(G.ships, G.spots, G.cash[me] ?? 0)) return doNow(t('hint.place'), 'spot');
      return doNow(t('hint.placeOrSkip', { skip: t('skipPlace') }), ['spot', 'skip']);
    }
    case 'roll': return doNow(t('hint.roll', { roll: t('roll') }), 'roll');
    case 'board': return doNow(t('hint.board', { stay: t('stay'), confirm }), 'choice', 'confirm');
    case 'navigate': return doNow(t('hint.navigate', { move: t('move'), stay: t('noMove') }), ['shift', 'stay'], 'move');
    case 'plunder': return doNow(t('hint.plunder', { confirm }), 'choice', 'confirm');
  }
};
