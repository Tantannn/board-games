import type { SeatStatus } from '@/lib';
import { AvatarZoom, Collapsible, SeatTag, type AvatarId } from '@/ui';
import { tileKind, TILE_IDS, type TileId } from '../../constants';
import { useState } from 'react';
import { t, tileName } from '../../messages';
import { projectedLines, sumLines } from '../../scoring/scoringLogic';
import { tileHint } from './tileHints';
import type { CaravanView } from '../../types';
import { TileChip } from '../market/TileChip';
import { TipBox } from '../market/TipBox';

interface PlayersPanelProps {
  readonly G: CaravanView;
  readonly me: string;
  readonly names: Readonly<Record<string, string>>;
  readonly avatars: Readonly<Record<string, AvatarId>>;
  readonly status: Readonly<Record<string, SeatStatus>>;
}

const ORDER = TILE_IDS.filter((id) => tileKind(id) !== 'bell' && tileKind(id) !== 'setback');
const grouped = (tiles: readonly TileId[]) =>
  ORDER.map((id) => ({ id, count: tiles.filter((x) => x === id).length })).filter((g) => g.count > 0);

export const PlayersPanel = ({ G, me, names, avatars, status }: PlayersPanelProps) => {
  const [shown, setShown] = useState<{ player: string; id: TileId } | null>(null);

  const projected = projectedLines(G.tableau, true);
  const active = G.stage.kind === 'turn' || G.stage.kind === 'setback' ? G.stage.actor : null;

  return (
    <Collapsible title={<><span aria-hidden="true">👥</span> {t('players')}</>}>
      <ul className="cv-players" data-tour="players">
        {Object.keys(G.score).map((id) => (
          <li key={id} className={`cv-player cv-player-grad cv-p${Number(id) % 8} ${active === id ? 'cv-player-active' : ''}`}>
            <div className="cv-player-head">
              <strong><AvatarZoom seat={id} id={avatars[id] ?? 'propeller'} name={names[id] ?? id}
 labels={{ enlarge: t('enlargePawn'), close: t('close') }} /> {names[id] ?? id}{id === me ? ` ${t('you')}` : ''}<SeatTag status={status[id] ?? null} labels={{ quit: t('seat.quit'), offline: t('seat.offline') }} /></strong>
              <span><span aria-hidden="true">🏆</span> {t('score')}: <strong>{G.score[id]}</strong></span>
              <span className="cv-muted" title={t('proj.help')}>
                {t('proj.line', { n: Math.max(0, (G.score[id] ?? 0) + sumLines(projected[id] ?? [])) })}
              </span>
              <span className="cv-muted">
                <span aria-hidden="true">🔏</span> {t('sealsUp', { n: G.up[id]?.length ?? 0 })} · {t('sealsDown', { n: G.downCount[id] ?? 0 })}
              </span>
            </div>
            <div className="cv-tiles">
              {grouped(G.tableau[id] ?? []).map((g) => <TileChip key={g.id} id={g.id} count={g.count} selected={shown?.player === id && shown.id === g.id}
                onPreview={() => setShown({ player: id, id: g.id })} />)}
              {(G.tableau[id] ?? []).length === 0 && <span className="cv-muted">{t('tableauEmpty')}</span>}
            </div>
            <TipBox title={shown?.player === id ? tileName(shown.id) : undefined}
              lines={shown?.player === id ? tileHint(shown.id, id, G.tableau) : undefined} />
          </li>
        ))}
      </ul>
    </Collapsible>
  );
};
