import { Collapsible } from '@/ui';
import { t } from '../../messages';
import type { ScoreSheet } from '../../types';
import { SCORE_ICON } from '../icons';

const PARTS = ['conflict', 'treasury', 'stages', 'civic', 'logistics', 'syndicate', 'research'] as const;

interface LiveScoresProps {
  readonly scores: Readonly<Record<string, ScoreSheet>>;
  readonly names: Readonly<Record<string, string>>;
  readonly me: string;
}

/** The current Prestige of every player as a ranked card, with coloured chips for each source. */
export const LiveScores = ({ scores, names, me }: LiveScoresProps) => {
  const ranked = Object.entries(scores).sort(([, a], [, b]) => b.total - a.total || b.credits - a.credits);
  return (
    <Collapsible title={t('score.live')} className="sm-live">
      <ol className="sm-live-list" data-tour="scores">
        {ranked.map(([id, sheet], i) => (
          <li key={id} className={`sm-live-card tb-p${id}`}>
            <span className="sm-live-rank">{i === 0 ? '👑' : i + 1}</span>
            <span className="sm-live-name tb-who">{names[id] ?? id}{id === me ? ` ${t('you')}` : ''}</span>
            <span className="sm-live-total" aria-label={t('score.total')}>{sheet.total}</span>
            <span className="sm-live-parts">
              {PARTS.filter((p) => sheet[p] !== 0).map((p) => (
                <span key={p} className={`sm-part sm-part-${p}`}><span aria-hidden="true">{SCORE_ICON[p]}</span> {t(`score.${p}`)} {sheet[p]}</span>
              ))}
              <span className="sm-part sm-part-credits"><span aria-hidden="true">🪙</span> {t('credits', { n: sheet.credits })}</span>
            </span>
          </li>
        ))}
      </ol>
      <p className="tb-muted">{t('score.liveHint')}</p>
    </Collapsible>
  );
};
