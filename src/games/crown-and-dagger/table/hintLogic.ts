import { doNow, WAIT, type Hint } from '@/ui';
import { FORCED_USURP_AT } from '../constants';
import { nameOf, t } from '../messages';
import { aliveCount, isAlive } from '../rules/ruleLogic';
import type { CrownView } from '../types';

/** What this noble should do now. */
export const hintFor = (G: CrownView, me: string): Hint | null => {
  const noble = G.nobles[me];
  const s = G.stage;
  if (!noble || s.kind === 'over' || !isAlive(G, me)) return null;

  switch (s.kind) {
    case 'declare': {
      if (s.actor !== me) return WAIT;
      const text = noble.coins >= FORCED_USURP_AT ? t('hint.usurp', { usurp: nameOf('act', 'usurp') }) : t('hint.declare');
      return doNow(text, 'decree', 'target');
    }
    case 'challengeAction':
    case 'challengeBlock':
      return s.pending.includes(me) ? doNow(t('hint.challenge', { challenge: t('win.challenge'), pass: t('win.pass') }), 'answer') : WAIT;
    case 'block':
      return s.pending.includes(me) ? doNow(t('hint.block', { pass: t('block.pass') }), 'answer') : WAIT;
    case 'lose':
      return s.who === me ? doNow(t('hint.lose', { confirm: t('markConfirm') }), 'card', 'confirm') : WAIT;
    case 'exchange':
      return s.actor === me ? doNow(t('hint.exchange', { n: aliveCount(noble), confirm: t('ex.confirm') }), 'card', 'keep') : WAIT;
  }
};
