import { log } from '@/lib';
import { NIGHTS } from '../constants';
import { t } from '../messages';
import type { MarketStage } from '../types';
import { RulesDialog } from './RulesDialog';

const PHASES = ['draw', 'trade', 'place', 'income'] as const;

interface StatusBarProps {
  readonly night: number;
  readonly stage: MarketStage;
  readonly winnerName: string | null;
}

const toggleFullscreen = () => {
  const action = document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen();
  action.catch((e: unknown) => log.error('Fullscreen failed', e));
};

export const StatusBar = ({ night, stage, winnerName }: StatusBarProps) => (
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
      </>
    ) : (
      <span className="nm-night">{t('gameOver', { name: winnerName })}</span>
    )}
    <div className="nm-status-actions">
      <RulesDialog />
      <button type="button" className="nm-btn" onClick={toggleFullscreen}>⛶ {t('fullscreen')}</button>
    </div>
  </header>
);
