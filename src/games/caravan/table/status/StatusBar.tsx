import { bagBackSprite } from '../../assets';
import { SEASONS } from '../../constants';
import { t } from '../../messages';
import type { CaravanView } from '../../types';
import { Button, ExitButton, InviteButton, SoundToggle } from '@/ui';

interface StatusBarProps {
  readonly G: CaravanView;
  readonly me: string;
  readonly names: Readonly<Record<string, string>>;
  readonly winnerName: string | null;
  readonly onRules: () => void;
}

export const StatusBar = ({ G, me, names, winnerName, onRules }: StatusBarProps) => {
  const actor = G.stage.kind === 'turn' ? G.stage.actor : null;
  return (
    <header className="cv-status">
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
      <span className="cv-muted cv-bag"><img className="cv-bag-img" src={bagBackSprite()} alt="" /> {t('bag', { n: G.bagSize })}</span>
      <span className="cv-spacer" />
      <SoundToggle muteLabel={t('soundOn')} unmuteLabel={t('soundOff')} />
      <Button size="sm" onClick={onRules}>{t('rules')}</Button>
      <InviteButton />
      <ExitButton />
    </header>
  );
};
