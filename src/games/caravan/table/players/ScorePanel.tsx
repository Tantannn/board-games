import { scoreName, t } from '../../messages';
import type { CaravanView, SeasonReport } from '../../types';

interface ScorePanelProps {
  readonly report: SeasonReport;
  readonly final: boolean;
  readonly names: Readonly<Record<string, string>>;
}

export const ScorePanel = ({ report, final, names }: ScorePanelProps) => (
  <section className="cv-panel">
    <h3>{final ? t('rep.final') : t('rep.title', { n: report.season })}</h3>
    <table className="cv-scores">
      <tbody>
        {Object.entries(report.lines).map(([id, lines]) => (
          <tr key={id}>
            <th scope="row">{names[id] ?? id}</th>
            <td>
              {lines.map((l) => (
                <span key={l.key} className="cv-line">
                  {scoreName(l.key)} {l.points > 0 ? `+${l.points}` : l.points}
                </span>
              ))}
            </td>
            <td><strong>{report.scores[id]}</strong></td>
          </tr>
        ))}
      </tbody>
    </table>
  </section>
);

export const lastReport = (G: CaravanView): SeasonReport | null => G.reports[G.reports.length - 1] ?? null;
