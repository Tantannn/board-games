import { DICE, type DieKind, type Face } from '../../constants';
import { t } from '../../messages';

export const DICE_LABEL = { skirmish: 'fSkirmish', assault: 'fAssault', raid: 'fRaid' } as const satisfies Record<DieKind, string>;

const ICONS = ['ship', 'bld', 'self', 'icpt', 'keys'] as const satisfies readonly (keyof Face)[];

const faceText = (face: Face): string =>
  ICONS.filter((k) => face[k] > 0).map((k) => t(`die.${k}`, { n: face[k] })).join(' + ') || t('die.blank');

/** The six faces of a die, read from the rules data so the text cannot drift from the game. */
export const facesText = (kind: DieKind): string => DICE[kind].map(faceText).join(' / ');
