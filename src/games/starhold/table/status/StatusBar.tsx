import { slotOf } from '../../constants';
import { sectorBackSprite } from '../../assets';
import { t } from '../../messages';
import type { StarholdView } from '../../types';
import { ROLE_ICON } from '../cards/roleIcons';
import { gameProgress } from '../../flow/progressLogic';
import { STAT_ICON } from '../icons';
import { PhaseClock } from '../../timer/PhaseClock';
import { Button, ConfirmDialog, InviteButton, LocaleToggle, SoundToggle } from '@/ui';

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
  const progress = gameProgress(G.players, G.goal, G.completed);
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
      {winnerName === null && (
        <span className={`sh-progress ${progress.finalRound ? 'sh-progress-final' : ''}`}>
          <span aria-hidden="true">{progress.finalRound ? STAT_ICON.final : STAT_ICON.goal}</span>{' '}
          {progress.finalRound ? t('progressFinal') : t('progressStations', { n: progress.leaderSectors, goal: progress.goal })}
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
      <LocaleToggle />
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
