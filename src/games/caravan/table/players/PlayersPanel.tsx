import { tileKind, TILE_IDS, type TileId } from '../../constants';
import { t } from '../../messages';
import type { CaravanView } from '../../types';
import { TileChip } from '../market/TileChip';

interface PlayersPanelProps {
  readonly G: CaravanView;
  readonly me: string;
  readonly names: Readonly<Record<string, string>>;
}

const ORDER = TILE_IDS.filter((id) => tileKind(id) !== 'bell' && tileKind(id) !== 'setback');
const grouped = (tiles: readonly TileId[]) =>
  ORDER.map((id) => ({ id, count: tiles.filter((x) => x === id).length })).filter((g) => g.count > 0);

export const PlayersPanel = ({ G, me, names }: PlayersPanelProps) => {
  const active = G.stage.kind === 'turn' ? G.stage.actor : G.stage.kind === 'setback' ? G.stage.actor : null;
  return (
    <section className="cv-panel">
      <h3>{t('players')}</h3>
      <ul className="cv-players">
        {Object.keys(G.score).map((id) => (
          <li key={id} className={`cv-player cv-p${Number(id) % 8} ${active === id ? 'cv-player-active' : ''}`}>
            <div className="cv-player-head">
              <strong>{names[id] ?? id}{id === me ? ` ${t('you')}` : ''}</strong>
              <span>{t('score')}: <strong>{G.score[id]}</strong></span>
              <span className="cv-muted">
                {t('sealsUp', { n: G.up[id]?.length ?? 0 })} · {t('sealsDown', { n: G.downCount[id] ?? 0 })}
              </span>
            </div>
            <div className="cv-tiles">
              {grouped(G.tableau[id] ?? []).map((g) => <TileChip key={g.id} id={g.id} count={g.count} />)}
              {(G.tableau[id] ?? []).length === 0 && <span className="cv-muted">{t('tableauEmpty')}</span>}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
};
