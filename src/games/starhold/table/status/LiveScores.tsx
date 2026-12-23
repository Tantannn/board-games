import { Collapsible } from '@/ui';
import { t } from '../../messages';
import type { ScoreBreakdown } from '../../scoring/scoringLogic';
import { SCORE_ICON } from '../icons';

const PARTS = ['sectors', 'spectrum', 'online', 'experimental', 'upgrades'] as const;

interface LiveScoresProps {
  readonly scores: Readonly<Record<string, ScoreBreakdown>>;
  readonly names: Readonly<Record<string, string>>;
  readonly me: string;
}

/** Score of every player right now (public data only), ranked, with a chip per source. */
export const LiveScores = ({ scores, names, me }: LiveScoresProps) => {
  const ranked = Object.entries(scores).sort(([, a], [, b]) => b.total - a.total);
  return (
    <Collapsible title={t('score.live')} className="sh-live">
      <ol className="sh-live-list">
        {ranked.map(([id, s], i) => (
          <li key={id} className={`sh-live-card sh-owner-${id}`}>
            <span className="sh-live-rank">{i === 0 ? '👑' : i + 1}</span>
            <span className="sh-live-name">{names[id] ?? id}{id === me ? ` ${t('you')}` : ''}</span>
            <span className="sh-live-total" aria-label={t('score.total')}>{s.total}</span>
            <span className="sh-live-parts">
              {PARTS.filter((p) => s[p] !== 0).map((p) => (
                <span key={p} className={`sh-part sh-part-${p}`}><span aria-hidden="true">{SCORE_ICON[p]}</span> {t(`score.${p}`)} {s[p]}</span>
              ))}
            </span>
          </li>
        ))}
      </ol>
      <p className="sh-muted">{t('score.liveHint')}</p>
    </Collapsible>
  );
};
