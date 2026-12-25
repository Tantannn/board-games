import type { CSSProperties } from 'react';
import { boardSprite, cargoSprite } from '../../assets';
import { CARGO_IDS, SPOT_COST, SPOT_IDS, type SpotId } from '../../constants';
import { t } from '../../messages';
import { previewSpot } from '../../rules/previewLogic';
import type { CloudportView } from '../../types';
import { EXCHANGE_CELL, SPOT_BOX, exchangePoint, shipPoint, type Box, type Point } from './boardCoords';
import { Avatar, BoardFrame, Pressable, type AvatarId } from '@/ui';

interface BoardMapProps {
  readonly G: CloudportView;
  readonly names: Readonly<Record<string, string>>;
  readonly avatars: Readonly<Record<string, AvatarId>>;
  /** Null when the viewer is not placing an Agent. */
  readonly cash: number | null;
  readonly onPlace: (spot: SpotId) => void;
}

const at = (p: Point): CSSProperties => ({ left: `${p.x}%`, top: `${p.y}%` });
const boxAt = (b: Box): CSSProperties => ({ ...at(b), width: `${b.w}%`, height: `${b.h}%` });

export const BoardMap = ({ G, names, avatars, cash, onPlace }: BoardMapProps) => (
  <section data-tour="board" className="tb-panel cp-map-panel" aria-label={t('boardMap')}>
    <BoardFrame ratio={4 / 3} labels={{ enlarge: t('enlargeBoard'), close: t('close') }}>
      <img className="cp-map-img" src={boardSprite()} alt="" draggable={false} />
      {CARGO_IDS.map((cargo) => (
        <span key={cargo} className={`cp-mark cp-${cargo}`} aria-hidden="true"
          style={{ ...at(exchangePoint(cargo, G.track[cargo])), width: `${EXCHANGE_CELL.w}%`, height: `${EXCHANGE_CELL.h}%` }} />
      ))}
      {SPOT_IDS.map((spot) => {
        const owner = G.spots[spot];
        const preview = cash === null ? null : previewSpot(G.spots, spot, cash);
        const price = preview === null ? null : -preview.cash;
        const label = t(`spot.${spot}`);
        const tip = `${label} · ${t('florins', { n: SPOT_COST[spot] })} · ${t(`hint.${spot}`)}`;
        return (
          <Pressable key={spot} className={`cp-spot ${price === null ? '' : 'cp-open'}`} style={boxAt(SPOT_BOX[spot])}
            data-hint="spot" disabled={price === null} title={price === null || cash === null ? tip : `${tip} · ${t('cashAfter', { n: cash - price })}`}
            aria-label={price === null || cash === null ? tip : `${t('takeSpot', { spot: label, n: price })}. ${t('cashAfter', { n: cash - price })}`} onClick={() => onPlace(spot)}>
            {owner !== null && (
              <span className={`cp-owner tb-p${owner}`} title={names[owner] ?? owner}>
                <Avatar id={avatars[owner] ?? 'propeller'} label={names[owner] ?? owner} />
              </span>
            )}
          </Pressable>
        );
      })}
      {G.ships.map((ship, lane) => (
        <img key={ship.cargo} className={`cp-token ${ship.status === 'sailing' ? '' : 'cp-token-arrived'}`}
          src={cargoSprite(ship.cargo)} alt="" title={t(`cargo.${ship.cargo}`)} style={at(shipPoint(ship, lane))} />
      ))}
    </BoardFrame>
  </section>
);
