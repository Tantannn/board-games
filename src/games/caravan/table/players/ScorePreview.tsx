import { SEASONS } from '../../constants';
import { scoreName, t } from '../../messages';
import { projectedLines, sumLines } from '../../scoring/scoringLogic';
import type { CaravanView, ScoreLine } from '../../types';

interface ScorePreviewProps {
  readonly G: CaravanView;
  readonly names: Readonly<Record<string, string>>;
}

// A live "if the Season ended now" tally, using the same scoring code as the real thing.
export const ScorePreview = ({ G, names }: ScorePreviewProps) => {
  const last = G.season >= SEASONS;
  const lines = projectedLines(G.tableau, last);
  const rows = Object.keys(G.score).map((id) => {
    const mine: readonly ScoreLine[] = lines[id] ?? [];
    const shown = mine.filter((l) => l.points !== 0);
    return { id, shown, projected: Math.max(0, (G.score[id] ?? 0) + sumLines(mine)) };
  });

  return (
    <details className="cv-panel">
      <summary><strong>{t('prev.title')}</strong></summary>
      <p className="cv-muted">{last ? t('prev.hintLast') : t('prev.hint')}</p>
      <table className="cv-scores">
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <th scope="row">{names[r.id] ?? r.id}</th>
              <td>
                {r.shown.length === 0 && <span className="cv-muted">{t('prev.none')}</span>}
                {r.shown.map((l) => (
                  <span key={l.key} className="cv-line">
                    {scoreName(l.key)} {l.points > 0 ? `+${l.points}` : l.points}
                  </span>
                ))}
              </td>
              <td><strong>{G.score[r.id]} → {r.projected}</strong></td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
};
