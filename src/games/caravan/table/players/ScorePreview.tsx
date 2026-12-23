import { Collapsible } from '@/ui';
import { SEASONS } from '../../constants';
import { scoreName, t } from '../../messages';
import { projectedLines, sumLines } from '../../scoring/scoringLogic';
import type { CaravanView, ScoreLine } from '../../types';
import { SCORE_ICON, STAT_ICON } from '../icons';

interface ScorePreviewProps {
  readonly G: CaravanView;
  readonly names: Readonly<Record<string, string>>;
  readonly me: string;
}

// A live "if the Season ended now" tally, ranked, using the same scoring code as the real thing.
export const ScorePreview = ({ G, names, me }: ScorePreviewProps) => {
  const last = G.season >= SEASONS;
  const lines = projectedLines(G.tableau, last);
  const rows = Object.keys(G.score)
    .map((id) => {
      const mine: readonly ScoreLine[] = lines[id] ?? [];
      return { id, shown: mine.filter((l) => l.points !== 0), projected: Math.max(0, (G.score[id] ?? 0) + sumLines(mine)) };
    })
    .sort((a, b) => b.projected - a.projected);

  return (
    <Collapsible title={<><span aria-hidden="true">{STAT_ICON.score}</span> {t('live.title')}</>} className="cv-live">
      <ol className="cv-live-list">
        {rows.map((r, i) => (
          <li key={r.id} className={`cv-live-card cv-p${Number(r.id) % 8}`}>
            <span className="cv-live-rank">{i === 0 ? '👑' : i + 1}</span>
            <span className="cv-live-name">{names[r.id] ?? r.id}{r.id === me ? ` ${t('you')}` : ''}</span>
            <span className="cv-live-total">{G.score[r.id]} → {r.projected}</span>
            <span className="cv-live-parts">
              {r.shown.length === 0 && <span className="cv-muted">{t('prev.none')}</span>}
              {r.shown.map((l) => (
                <span key={l.key} className="cv-part">
                  <span aria-hidden="true">{SCORE_ICON[l.key]}</span> {scoreName(l.key)} {l.points > 0 ? `+${l.points}` : l.points}
                </span>
              ))}
            </span>
          </li>
        ))}
      </ol>
      <p className="cv-muted">{last ? t('prev.hintLast') : t('prev.hint')}</p>
    </Collapsible>
  );
};
