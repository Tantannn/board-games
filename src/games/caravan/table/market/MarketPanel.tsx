import { canTakeWithBroker } from '../../constants';
import { t } from '../../messages';
import type { CaravanView } from '../../types';
import { TileChip } from './TileChip';

interface MarketPanelProps {
  readonly G: CaravanView;
  /** Market indexes chosen for Brokers. */
  readonly picked: readonly number[];
  readonly onPick: ((index: number) => void) | null;
}

export const MarketPanel = ({ G, picked, onPick }: MarketPanelProps) => (
  <section className="cv-panel">
    <h3>{t('track')}</h3>
    <ol className="cv-track" aria-label={t('track')}>
      {Array.from({ length: G.trackSize }, (_, i) => (
        <li key={i} className={`cv-bell ${i < G.bells ? 'cv-bell-on' : ''}`}>{i < G.bells ? '🔔' : '·'}</li>
      ))}
    </ol>
    <div className="cv-market-head">
      <h3>{t('market')}</h3>
      <span className="cv-center" title={t('center')}>{t('center')}: <strong>{G.center}</strong></span>
    </div>
    <div className="cv-tiles">
      {G.market.length === 0 && <span className="cv-muted">{t('marketEmpty')}</span>}
      {G.market.map((id, i) => (
        <TileChip key={`${id}-${i}`} id={id} selected={picked.includes(i)} onClick={onPick && canTakeWithBroker(id) ? () => onPick(i) : undefined} />
      ))}
    </div>
  </section>
);
