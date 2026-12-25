import { bagBackSprite } from '../../assets';
import { SEASONS } from '../../constants';
import { progressOf } from '../../rules/progressLogic';
import { STAT_ICON } from '../icons';
import { t } from '../../messages';
import type { CaravanView } from '../../types';
import { Button, HintToggle, ExitButton, InviteButton, ToolsMenu, TourButton, TutorialButton, useTurnTitle, LocaleToggle, SoundToggle } from '@/ui';

interface StatusBarProps {
  readonly G: CaravanView;
  readonly me: string;
  readonly names: Readonly<Record<string, string>>;
  readonly winnerName: string | null;
  readonly onRules: () => void;
}

export const StatusBar = ({ G, me, names, winnerName, onRules }: StatusBarProps) => {
  const actor = G.stage.kind === 'turn' ? G.stage.actor : null;

  useTurnTitle(actor === me && winnerName === null, t('yourTurn'));

  const progress = progressOf(G.season, G.bells, G.trackSize);
  return (
    <header className="cv-status" data-tour="status">
      <h1 className="cv-title">{t('title')}</h1>
      {winnerName !== null ? (
        <strong role="status">{t('gameOver', { name: winnerName })}</strong>
      ) : (
        <span>{t('season', { n: G.season, total: SEASONS })}</span>
      )}
      {actor !== null && winnerName === null && (
        <span className={`cv-banner ${actor === me ? 'cv-banner-me' : ''}`}>
          {actor === me ? t('yourTurn') : t('turnOf', { name: names[actor] ?? actor })}
        </span>
      )}
      {winnerName === null && G.stage.kind !== 'over' && (
        <span className="cv-progress">
          <span aria-hidden="true">{STAT_ICON.bells}</span> {t('progress.bells', { n: progress.bellsLeft })} ·{' '}
          <span aria-hidden="true">{STAT_ICON.seasons}</span>{' '}
          {progress.seasonsAfter === 0 ? t('progress.last') : t('progress.seasons', { n: progress.seasonsAfter })}
        </span>
      )}
      <span className="cv-muted cv-bag"><img className="cv-bag-img" src={bagBackSprite()} alt="" /> {t('bag', { n: G.bagSize })}</span>
      <span className="cv-spacer" />
      <ToolsMenu>
        <LocaleToggle />
        <SoundToggle muteLabel={t('soundOn')} unmuteLabel={t('soundOff')} />
        <TutorialButton />
        <TourButton />
        <HintToggle />
        <Button size="sm" onClick={onRules}>{t('rules')}</Button>
        <InviteButton />
        <ExitButton />
      </ToolsMenu>
    </header>
  );
};
