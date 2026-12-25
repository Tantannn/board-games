import { doNow, WAIT, type Hint } from '@/ui';
import { t } from '../messages';
import type { LightView, Power } from '../types';

const PICK_KEY = {
  copy: 'hint.player', steal: 'hint.player', fog: 'hint.twoPlayers',
  lonePeek: 'hint.tide', drift: 'hint.tide', look: 'hint.look',
} as const satisfies Record<Power, string>;

/** What this villager should do now. The view only says `power` to the player who is awake. */
export const hintFor = (G: LightView, me: string | null): Hint | null => {
  const s = G.stage;
  if (me === null || s.kind === 'over') return null;

  switch (s.kind) {
    case 'peek':
    case 'day':
      return s.ready.includes(me) ? WAIT : doNow(t(`hint.${s.kind}`, { ready: t(`${s.kind}.ready`) }), 'send');
    case 'night':
      return s.power === null ? WAIT : doNow(t(PICK_KEY[s.power], { go: t(`do.${s.power}`) }), 'card', 'send');
    case 'vote': return s.myVote === null ? doNow(t('hint.vote'), 'card', 'send') : WAIT;
  }
};
