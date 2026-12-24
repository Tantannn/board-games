import type { SeatStatus } from '@/lib';
import { AvatarZoom, Collapsible, SeatTag, type AvatarId } from '@/ui';
import { t } from '../../messages';
import { Money } from '../Money';
import type { ReliquaryView } from '../../types';
import { ICON } from '../icons';
import { ArtifactCard } from '../auction/ArtifactCard';

interface PlayersPanelProps {
  readonly G: ReliquaryView;
  readonly me: string;
  readonly names: Readonly<Record<string, string>>;
  readonly avatars: Readonly<Record<string, AvatarId>>;
  readonly status: Readonly<Record<string, SeatStatus>>;
}

export const PlayersPanel = ({ G, me, names, avatars, status }: PlayersPanelProps) => (
  <section data-tour="players" className="tb-panel">
    <h3>{t('players')}</h3>
    <ul className="rq-players">
      {Object.keys(G.cash).map((id) => {
        const cash = G.cash[id] ?? null;
        const won = G.won[id] ?? [];
        return (
          <li key={id} className={`rq-player tb-p${id}`}>
            <div className="tb-row">
              <strong className="tb-who"><AvatarZoom seat={id} id={avatars[id] ?? 'propeller'} name={names[id] ?? id}
 labels={{ enlarge: t('enlargePawn'), close: t('close') }} /> {names[id] ?? id}{id === me ? ` ${t('you')}` : ''}<SeatTag status={status[id] ?? null} labels={{ quit: t('seat.quit'), offline: t('seat.offline') }} /></strong>
              <span><span aria-hidden="true">{ICON.cash}</span> {t('cash')} {cash === null ? t('secret') : <Money n={cash} />}</span>
              <span className="tb-muted"><span aria-hidden="true">{ICON.cards}</span> {t('cards', { n: G.handCounts[id] ?? 0 })}</span>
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
