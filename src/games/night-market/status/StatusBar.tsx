import { log } from '@/lib';
import { NIGHTS } from '../constants';
import { t } from '../messages';
import type { MarketStage } from '../types';
import { PhaseClock } from '../timer/PhaseClock';
import type { TimerMode } from '../timer/timerLogic';
import { QuitButton } from '../session/QuitButton';
import { RulesDialog } from './RulesDialog';
import { Button, InviteButton, SoundToggle } from '@/ui';

const PHASES = ['claim', 'draw', 'trade', 'place', 'income'] as const;

interface StatusBarProps {
  readonly night: number;
  readonly stage: MarketStage;
  readonly winnerName: string | null;
  readonly endsAt: number | null;
  readonly timerMode: TimerMode;
  readonly onTimeUp?: (() => void) | undefined;
  /** Only for seated players still in the game. */
  readonly onQuit?: (() => void) | undefined;
}

const toggleFullscreen = () => {
  const action = document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen();
  action.catch((e: unknown) => log.error('Fullscreen failed', e));
};

export const StatusBar = ({ night, stage, winnerName, endsAt, timerMode, onTimeUp, onQuit }: StatusBarProps) => (
  <header className="nm-status">
    <h1 className="nm-title">{t('title')}</h1>
    {winnerName === null ? (
      <>
        <span className="nm-night">{t('nightStatus', { night: Math.min(night, NIGHTS), total: NIGHTS, stage: t(`stage.${stage}`) })}</span>
        <ol className="nm-phases">
          {PHASES.map((p) => (
            <li key={p} className={p === stage ? 'nm-phase-on' : ''} aria-current={p === stage ? 'step' : undefined}>
              {t(`phase.${p}`)}
            </li>
          ))}
        </ol>
        <PhaseClock key={endsAt} endsAt={endsAt} mode={timerMode} onTimeUp={onTimeUp} />
      </>
    ) : (
      <span className="nm-night">{t('gameOver', { name: winnerName })}</span>
    )}
    <div className="nm-status-actions">
      <SoundToggle muteLabel={t('soundOn')} unmuteLabel={t('soundOff')} />
      <RulesDialog />
      <Button onClick={toggleFullscreen}>⛶ {t('fullscreen')}</Button>
      <InviteButton />
      {onQuit && <QuitButton onQuit={onQuit} />}
    </div>
  </header>
);
