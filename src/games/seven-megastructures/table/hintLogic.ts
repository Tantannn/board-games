import { doNow, WAIT, type Hint } from '@/ui';
import { t } from '../messages';
import type { MegaView } from '../types';

/** What this architect should do now. */
export const hintFor = (G: MegaView, me: string): Hint | null => {
  if (!G.seats.includes(me) || G.phase === 'over') return null;
  if (G.reviving.includes(me)) {
    return doNow(t('hint.revive', { confirm: t('markConfirm'), none: t('reviveNone') }), ['hand', 'none'], 'confirm');
  }
  if (G.myChoice !== null || G.myHand.length === 0) return WAIT;
  return doNow(t('hint.pick', { build: t('build'), stage: t('buildStage'), scrap: t('scrap') }), 'hand', 'action');
};
