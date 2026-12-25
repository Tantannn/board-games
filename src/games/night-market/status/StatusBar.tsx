import { log } from '@/lib';
import { NIGHTS } from '../constants';
import { nightsLeft } from './progressLogic';
import { t } from '../messages';
import type { MarketStage } from '../types';
import { PhaseClock } from '../flow/PhaseClock';
import type { TimerMode } from '../flow/timerLogic';
import { QuitButton } from '../session/QuitButton';
import { RulesDialog } from './RulesDialog';
import { Button, HintToggle, InviteButton, LocaleToggle, SoundToggle, ToolsMenu, TourButton, TutorialButton } from '@/ui';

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
  <header className="nm-status" data-tour="status">
    <h1 className="nm-title">{t('title')}</h1>
    {winnerName === null ? (
      <>
        <span className="nm-night">🌙 {t(nightsLeft(night) === 0 ? 'nightsLeftLast' : 'nightsLeftStatus', { night: Math.min(night, NIGHTS), total: NIGHTS, left: nightsLeft(night), stage: t(`stage.${stage}`) })}</span>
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
    <ToolsMenu>
      <LocaleToggle />
      <SoundToggle muteLabel={t('soundOn')} unmuteLabel={t('soundOff')} />
      <TutorialButton />
      <TourButton />
      <HintToggle />
      <RulesDialog />
      <Button onClick={toggleFullscreen}>⛶ {t('fullscreen')}</Button>
      <InviteButton />
      {onQuit && <QuitButton onQuit={onQuit} />}
    </ToolsMenu>
  </header>
);
