import { doNow, WAIT, type Hint } from '@/ui';
import { nameOf, t } from '../messages';
import { countessForced } from '../rules/effects';
import type { SealedView } from '../types';

/** What this courtier should do now. */
export const hintFor = (G: SealedView, me: string): Hint | null => {
  const s = G.stage;
  if (G.seats[me] === undefined || s.kind === 'over') return null;

  switch (s.kind) {
    case 'turn': {
      if (s.actor !== me) return WAIT;
      const text = countessForced(G.myHand) ? t('hint.forced', { card: nameOf('card', 'countess') }) : t('hint.turn');
      return doNow(text, 'hand', 'target', 'guess', 'play');
    }
    case 'chancellor':
      return s.actor === me ? doNow(t('hint.steward', { n: G.myHand.length - 1, confirm: t('ch.confirm') }), 'hand', 'stewardOk') : WAIT;
    case 'roundOver': return doNow(t('hint.nextRound', { next: t('ro.next') }), 'nextRound');
  }
};
