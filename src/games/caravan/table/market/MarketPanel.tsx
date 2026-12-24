import { useState, type CSSProperties } from 'react';
import { boardSprite, sealSprite, tileSprite } from '../../assets';
import { canTakeWithBroker, SEASONS, type TileId } from '../../constants';
import { t, tileName } from '../../messages';
import { marketHint } from '../players/tileHints';
import type { CaravanView } from '../../types';
import {
  CENTER_POINT, CENTER_SIZE, MARKET_SLOT, SEASON_SIZE, TRACK_CELL, TRACK_CELLS,
  marketPoint, seasonPoint, trackPoint, type Point,
} from './boardCoords';
import { TipBox } from './TipBox';
import { BoardFrame, Pressable } from '@/ui';

interface MarketPanelProps {
  readonly G: CaravanView;
  readonly me: string;
  /** Market indexes chosen for Brokers. */
  readonly picked: readonly number[];
  readonly onPick: ((index: number) => void) | null;
}

const at = (p: Point, w: number, h: number): CSSProperties => ({ left: `${p.x}%`, top: `${p.y}%`, width: `${w}%`, height: `${h}%` });

const TRACK_INDEXES = Array.from({ length: TRACK_CELLS }, (_, i) => i);
const SEASON_NUMBERS = Array.from({ length: SEASONS }, (_, i) => i + 1);

export const MarketPanel = ({ G, me, picked, onPick }: MarketPanelProps) => {
  const [shown, setShown] = useState<{ index: number; id: TileId } | null>(null);

  // Ignore a stale pick after the row changes.
  const tile = shown !== null && G.market[shown.index] === shown.id ? shown.id : undefined;

  return (
    <section className="cv-panel cv-map-panel" data-tour="market">
      <BoardFrame ratio={4 / 3} labels={{ enlarge: t('enlargeBoard'), close: t('close') }}>
        <img className="cv-map-img" src={boardSprite()} alt="" draggable={false} />
        {TRACK_INDEXES.map((i) => (
          <span key={i} aria-hidden="true" className={`cv-slot ${i >= G.trackSize ? 'cv-slot-unused' : ''}`}
            style={at(trackPoint(i), TRACK_CELL.w, TRACK_CELL.h)}>
            {i < G.bells && <img className="cv-slot-img" src={tileSprite('bell')} alt="" />}
          </span>
        ))}
        {SEASON_NUMBERS.map((n) => (
          <span key={n} aria-hidden="true" className={`cv-season ${n === G.season ? 'cv-season-now' : ''} ${n < G.season ? 'cv-season-done' : ''}`}
            style={at(seasonPoint(n), SEASON_SIZE, SEASON_SIZE * 4 / 3)} />
        ))}
        <img className="cv-center-seal" src={sealSprite(G.center)} alt="" title={t('center')} style={at(CENTER_POINT, CENTER_SIZE, CENTER_SIZE * 4 / 3)} />
        {G.market.map((id, i) => {
          const canPick = onPick !== null && canTakeWithBroker(id);
          return (
            <Pressable key={`${id}-${i}`} className={`cv-market-slot ${picked.includes(i) ? 'cv-tile-on' : ''} ${canPick ? 'cv-pickable' : ''}`}
              style={at(marketPoint(i), MARKET_SLOT.w, MARKET_SLOT.h)} aria-label={tileName(id)} aria-pressed={picked.includes(i)}
              onClick={canPick ? () => onPick(i) : () => setShown({ index: i, id })}
              onMouseEnter={() => setShown({ index: i, id })} onFocus={() => setShown({ index: i, id })}>
              <img src={tileSprite(id)} alt="" />
            </Pressable>
          );
        })}
      </BoardFrame>
      <p className="cv-muted cv-map-line">
        {t('track')}: <strong>{G.bells}/{G.trackSize}</strong> · {t('season', { n: G.season, total: SEASONS })} · {t('center')}: <strong>{G.center}</strong>
        {G.market.length === 0 && ` · ${t('marketEmpty')}`}
      </p>
      <TipBox title={tile === undefined ? undefined : tileName(tile)}
        lines={tile === undefined ? undefined : marketHint(tile, me, G.tableau)} />
    </section>
  );
};
