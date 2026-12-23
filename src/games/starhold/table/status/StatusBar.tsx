import { slotOf } from '../../constants';
import { sectorBackSprite } from '../../assets';
import { t } from '../../messages';
import type { StarholdView } from '../../types';
import { ROLE_ICON } from '../cards/roleIcons';
import { PhaseClock } from '../../timer/PhaseClock';
import { Button, ConfirmDialog, InviteButton, SoundToggle } from '@/ui';

interface StatusBarProps {
  readonly G: StarholdView;
  readonly me: string;
  readonly names: Readonly<Record<string, string>>;
  readonly winnerName: string | null;
  readonly onQuit?: (() => void) | undefined;
  readonly onRules: () => void;
  /** Only for seated players still in the game. */
  readonly onTimeUp?: (() => void) | undefined;
}

export const StatusBar = ({ G, me, names, winnerName, onQuit, onRules, onTimeUp }: StatusBarProps) => {
  const stage = G.stage;
  return (
    <header className="sh-status">
      <h1 className="sh-title">{t('title')}</h1>
      {winnerName !== null ? (
        <strong role="status">{t('gameOver', { name: winnerName })}</strong>
      ) : (
        <span>
          {t('roundStatus', { round: G.round })}
          {stage.kind === 'draft' && ` - ${t('draft.title')}`}
        </span>
      )}
      {stage.kind === 'turn' && winnerName === null && (
        <span className={`sh-banner ${stage.actor === me ? 'sh-banner-me' : ''}`}>
          <span aria-hidden="true">{ROLE_ICON[stage.call]}</span>
          {stage.actor === me ? t('yourTurnBanner') : t('turnOf', { name: names[stage.actor] ?? stage.actor })}
          <span className="sh-banner-role">{t('calling', { n: slotOf(stage.call), role: t(`role.${stage.call}`), name: '' }).replace(/:\s*$/, '')}</span>
        </span>
      )}
      {G.eliminated !== null && winnerName === null && (
        <span className="sh-chip-out">⛔ {t('eliminatedChip', { n: slotOf(G.eliminated), role: t(`role.${G.eliminated}`) })}</span>
      )}
      <span className="sh-muted"><img className="sh-back-img" src={sectorBackSprite()} alt="" /> {t('deckInfo', { deck: G.deckSize, discard: G.discardSize })}</span>
      {winnerName === null && <PhaseClock endsAt={G.phaseEndsAt} mode={G.timer.mode} onTimeUp={onTimeUp} />}
      <span className="sh-spacer" />
      <SoundToggle muteLabel={t('soundOn')} unmuteLabel={t('soundOff')} />
      <Button size="sm" onClick={onRules}>{t('rules')}</Button>
      <InviteButton />
      {onQuit && (
        <ConfirmDialog triggerLabel={t('quit')} title={t('quitTitle')} message={t('quitMessage')}
          confirmLabel={t('quitConfirm')} cancelLabel={t('quitCancel')} onConfirm={onQuit} />
      )}
    </header>
  );
};
