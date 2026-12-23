import { t } from '../../messages';
import type { MegaResult } from '../../types';

const COLUMNS = ['conflict', 'treasury', 'stages', 'civic', 'logistics', 'syndicate', 'research', 'total'] as const;

interface ScoreTableProps {
  readonly result: MegaResult;
  readonly names: Readonly<Record<string, string>>;
}

export const ScoreTable = ({ result, names }: ScoreTableProps) => (
  <section className="tb-panel">
    <h3>{t('score.title')}</h3>
    <table className="sm-score">
      <thead>
        <tr>
          <th scope="col">{t('score.player')}</th>
          {COLUMNS.map((c) => <th key={c} scope="col">{t(`score.${c}`)}</th>)}
        </tr>
      </thead>
      <tbody>
        {Object.entries(result.scores).map(([id, sheet]) => (
          <tr key={id} className={result.winners.includes(id) ? 'sm-winner' : ''}>
            <th scope="row" className={`tb-who tb-p${id}`}>{names[id] ?? id}</th>
            {COLUMNS.map((c) => <td key={c}>{sheet[c]}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  </section>
);
