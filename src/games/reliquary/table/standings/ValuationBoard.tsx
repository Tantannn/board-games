import { CONCLAVES, WORKSHOP_IDS } from '../../constants';
import { t } from '../../messages';
import type { ReliquaryView } from '../../types';

const ROWS = Array.from({ length: CONCLAVES }, (_, i) => i);

export const ValuationBoard = ({ G }: { readonly G: ReliquaryView }) => (
  <section className="tb-panel">
    <h3>{t('board')}</h3>
    <div className="rq-scroll">
      <table className="rq-board">
        <thead>
          <tr>
            <td />
            {WORKSHOP_IDS.map((w) => <th key={w} scope="col" className={`rq-${w} rq-workshop`}>{t(`workshop.${w}`)}</th>)}
          </tr>
        </thead>
        <tbody>
          {ROWS.map((i) => (
            <tr key={i}>
              <th scope="row">{t('boardConclave', { n: i + 1 })}</th>
              {WORKSHOP_IDS.map((w) => <td key={w}>{G.board[i]?.[w] || ''}</td>)}
            </tr>
          ))}
          <tr>
            <th scope="row">{t('boardPlayed')}</th>
            {WORKSHOP_IDS.map((w) => <td key={w}><strong>{G.played[w]}</strong></td>)}
          </tr>
          <tr>
            <th scope="row">{t('boardValue')}</th>
            {WORKSHOP_IDS.map((w) => <td key={w} className="tb-muted">{G.board.reduce((sum, row) => sum + row[w], 0)}+</td>)}
          </tr>
        </tbody>
      </table>
    </div>
  </section>
);
