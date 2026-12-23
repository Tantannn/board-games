import { t } from '../../messages';
import type { StarholdResult } from '../../game';

interface ScorePanelProps {
  readonly result: StarholdResult;
  readonly names: Readonly<Record<string, string>>;
}

export const ScorePanel = ({ result, names }: ScorePanelProps) => (
  <section className="sh-panel">
    <h3>{t('score.title')}</h3>
    <div className="sh-scores-wrap">
      <table className="sh-scores">
        <thead>
          <tr>
            <th />
            <th>{t('score.sectors')}</th>
            <th>{t('score.spectrum')}</th>
            <th>{t('score.online')}</th>
            <th>{t('score.experimental')}</th>
            <th>{t('score.upgrades')}</th>
            <th>{t('score.total')}</th>
          </tr>
        </thead>
        <tbody>
          {Object.entries(result.scores).sort(([, a], [, b]) => b.total - a.total).map(([id, s]) => (
            <tr key={id} className={result.winners.includes(id) ? 'sh-winner' : ''}>
              <th scope="row">{names[id] ?? id}</th>
              <td>{s.sectors}</td>
              <td>{s.spectrum}</td>
              <td>{s.online}</td>
              <td>{s.experimental}</td>
              <td>{s.upgrades}</td>
              <td><strong>{s.total}</strong></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </section>
);
