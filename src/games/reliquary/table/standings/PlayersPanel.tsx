import { t } from '../../messages';
import type { ReliquaryView } from '../../types';
import { ArtifactCard } from '../auction/ArtifactCard';

interface PlayersPanelProps {
  readonly G: ReliquaryView;
  readonly me: string;
  readonly names: Readonly<Record<string, string>>;
}

export const PlayersPanel = ({ G, me, names }: PlayersPanelProps) => (
  <section className="tb-panel">
    <h3>{t('players')}</h3>
    <ul className="rq-players">
      {Object.keys(G.cash).map((id) => {
        const cash = G.cash[id] ?? null;
        const won = G.won[id] ?? [];
        return (
          <li key={id} className={`rq-player tb-p${id}`}>
            <div className="tb-row">
              <strong className="tb-who">{names[id] ?? id}{id === me ? ` ${t('you')}` : ''}</strong>
              <span>{t('cash', { n: cash === null ? t('secret') : t('money', { n: cash }) })}</span>
              <span className="tb-muted">{t('cards', { n: G.handCounts[id] ?? 0 })}</span>
            </div>
            <div className="tb-row">
              {won.map((c) => <ArtifactCard key={c} card={c} onPick={null} />)}
              {won.length === 0 && <span className="tb-muted">{t('nothing')}</span>}
            </div>
          </li>
        );
      })}
    </ul>
  </section>
);
