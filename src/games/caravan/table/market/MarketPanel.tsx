import { canTakeWithBroker, type TileId } from '../../constants';
import { useState } from 'react';
import { t, tileName } from '../../messages';
import { marketHint } from '../players/tileHints';
import type { CaravanView } from '../../types';
import { TileChip } from './TileChip';
import { TipBox } from './TipBox';

interface MarketPanelProps {
  readonly G: CaravanView;
  readonly me: string;
  /** Market indexes chosen for Brokers. */
  readonly picked: readonly number[];
  readonly onPick: ((index: number) => void) | null;
}

export const MarketPanel = ({ G, me, picked, onPick }: MarketPanelProps) => {
  const [shown, setShown] = useState<{ index: number; id: TileId } | null>(null);
  // Ignore a stale pick after the row changes.
  const tile = shown !== null && G.market[shown.index] === shown.id ? shown.id : undefined;

  return (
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
        <TileChip key={`${id}-${i}`} id={id} selected={picked.includes(i)} onClick={onPick && canTakeWithBroker(id) ? () => onPick(i) : undefined}
          onPreview={() => setShown({ index: i, id })} />
      ))}
    </div>
    <TipBox title={tile === undefined ? undefined : tileName(tile)}
      lines={tile === undefined ? undefined : marketHint(tile, me, G.tableau)} />
  </section>
  );
};
