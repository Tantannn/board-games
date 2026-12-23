import type { SeatStatus } from '@/lib';
import { AvatarZoom, SeatTag, type AvatarId } from '@/ui';
import { t } from '../../messages';
import { neighborsOf } from '../../rules/cardLogic';
import { fleetOf } from '../../rules/cityLogic';
import type { MegaView } from '../../types';

interface PlayersPanelProps {
  readonly G: MegaView;
  readonly me: string;
  readonly names: Readonly<Record<string, string>>;
  readonly avatars: Readonly<Record<string, AvatarId>>;
  readonly status: Readonly<Record<string, SeatStatus>>;
}

const sideTag = (id: string, near: { left: string; right: string }): string | null => {
  if (id === near.left) return t('left');
  return id === near.right ? t('right') : null;
};

export const PlayersPanel = ({ G, me, names, avatars, status }: PlayersPanelProps) => {
  const near = neighborsOf(G.seats, me);
  return (
    <section className="tb-panel">
      <h3>{t('players')}</h3>
      <ul className="sm-players">
        {G.seats.map((id) => {
          const waiting = G.phase === 'play' && (G.handSize[id] ?? 0) > 0 && !G.ready[id];
          const tag = sideTag(id, near);
          return (
            <li key={id} className={`sm-player tb-p${id}`}>
              <strong className="tb-who">
                <AvatarZoom id={avatars[id] ?? 'propeller'} name={names[id] ?? id} labels={{ enlarge: names[id] ?? id, close: t('close') }} />
                {' '}{names[id] ?? id}{id === me ? ` ${t('you')}` : ''}
                <SeatTag status={status[id] ?? null} labels={{ quit: t('seat.quit'), offline: t('seat.offline') }} />
              </strong>
              {tag && <span className="tb-badge">{tag}</span>}
              <span>{t('credits', { n: G.credits[id] ?? 0 })}</span>
              <span>{t('fleet', { n: fleetOf(G, id) })}</span>
              <span>{t('stages', { n: G.stages[id] ?? 0 })}</span>
              <span>{t('victory', { n: (G.victory[id] ?? []).reduce((a, b) => a + b, 0) })}</span>
              <span>{t('attrition', { n: G.attrition[id] ?? 0 })}</span>
              {G.phase === 'play' && <span className="tb-muted">{waiting ? t('thinking') : t('ready')}</span>}
            </li>
          );
        })}
      </ul>
    </section>
  );
};
