import { doNow, WAIT, type Hint } from '@/ui';
import { ROLE, type RoleId } from '../constants';
import { t } from '../messages';
import { buildClosed, buildCost, isFreeBuild } from '../sectors/sectorLogic';
import type { StarholdView, TurnState } from '../types';
import { hasAbilityControls } from './play/AbilityPanel';

const canBuild = (G: StarholdView, me: string, call: RoleId, turn: TurnState): boolean => {
  const player = G.players[me];
  if (!player || call === ROLE.starScout || buildClosed(call, turn)) return false;
  return G.hand.some((c) => (turn.built < turn.buildLimit || isFreeBuild(c, turn)) && buildCost(c, player.station) <= player.credits);
};

/** The Neural Hijacker must choose before building. */
const canUseAbility = (call: RoleId, turn: TurnState): boolean =>
  !turn.used.includes('ability')
  && (call === ROLE.starScout || hasAbilityControls(call))
  && !(call === ROLE.neuralHijacker && turn.built > 0);

const turnHint = (G: StarholdView, me: string, call: RoleId, turn: TurnState): Hint => {
  if (turn.pending.length > 0) return doNow(t('hint.keep', { confirm: t('confirm') }), 'scan', 'keep');
  if (!turn.gathered) return doNow(t('hint.gather'), 'gather');
  if (turn.gatherOnly) return WAIT;

  const build = canBuild(G, me, call, turn);
  const ability = canUseAbility(call, turn);
  const mayEnd = G.tribute === null;
  if (!build && !ability && !mayEnd) return WAIT;
  const parts = [
    ...(build ? [t('hint.build', { build: t('build') })] : []),
    ...(ability ? [t('hint.ability', { role: t(`role.${call}`) })] : []),
    mayEnd ? t(build || ability ? 'hint.orEnd' : 'hint.end', { end: t('endTurn') }) : t('hint.tributeWait'),
  ];
  return doNow(parts.join(' '), [...(build ? ['hand'] : []), ...(ability ? ['ability'] : []), 'endTurn'], 'build');
};

/** What this commander should do now. */
export const hintFor = (G: StarholdView, me: string): Hint | null => {
  const s = G.stage;
  if (G.players[me] === undefined || G.left.includes(me) || s.kind === 'over') return null;
  if (G.tribute?.payer === me) return doNow(t('hint.tribute', { credit: t('tributePayCredit'), card: t('tributePayCard') }), 'tribute');

  switch (s.kind) {
    case 'draft': {
      const step = s.steps[s.step];
      if (step?.player !== me) return WAIT;
      return doNow(t(step.kind === 'burn' ? 'hint.burn' : 'hint.draft', { confirm: t('confirm') }), 'role', 'roleOk');
    }
    case 'theater': return s.queue[0] === me ? doNow(t('hint.theater', { pass: t('theater.pass') }), 'theater') : WAIT;
    case 'turn': return s.actor === me ? turnHint(G, me, s.call, s.turn) : WAIT;
  }
};
