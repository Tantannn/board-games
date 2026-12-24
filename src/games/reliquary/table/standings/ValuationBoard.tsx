import { boardSprite, emblemSprite, prestigeSprite } from '../../assets';
import { CONCLAVES, WORKSHOP_IDS } from '../../constants';
import { t } from '../../messages';
import type { ReliquaryView } from '../../types';
import { ROW_BAND, TOKEN_SIZE, cellPoint, rowY } from './boardCoords';
import { BoardFrame } from '@/ui';

const ROWS = Array.from({ length: CONCLAVES }, (_, i) => i);

export const ValuationBoard = ({ G }: { readonly G: ReliquaryView }) => (
  <section data-tour="board" className="tb-panel rq-map-panel" aria-label={t('board')}>
    <BoardFrame ratio={4 / 3} labels={{ enlarge: t('enlargeBoard'), close: t('close') }}>
      <img className="rq-map-img" src={boardSprite()} alt="" draggable={false} />
      {G.stage.kind !== 'over' && (
        <span className="rq-now" aria-hidden="true" style={{ left: `${ROW_BAND.x}%`, top: `${rowY(G.conclave - 1)}%`, width: `${ROW_BAND.w}%`, height: `${ROW_BAND.h}%` }} />
      )}
      {ROWS.flatMap((i) => WORKSHOP_IDS.map((w) => {
        const value = G.board[i]?.[w] ?? 0;
        const src = value === 0 ? null : prestigeSprite(value);
        if (src === null) return null;
        const p = cellPoint(i, w);
        const label = t('boardToken', { workshop: t(`workshop.${w}`), n: i + 1, value });
        return (
          <img key={`${i}-${w}`} className="rq-token-on" src={src} alt={label} title={label}
            style={{ left: `${p.x}%`, top: `${p.y}%`, width: `${TOKEN_SIZE}%` }} />
        );
      }))}
    </BoardFrame>
    <div className="rq-scroll">
      <table className="rq-board">
        <thead>
          <tr>
            <td />
            {WORKSHOP_IDS.map((w) => (
              <th key={w} scope="col" className={`rq-${w} rq-workshop`}>
                <img className="rq-emblem" src={emblemSprite(w)} alt="" loading="lazy" />
                {t(`workshop.${w}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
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
