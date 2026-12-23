import type { SeatStatus } from '@/lib';
import { AvatarZoom, SeatTag, type AvatarId } from '@/ui';
import { florinSprite } from '../../assets';
import { t } from '../../messages';
import { fortune } from '../../rules/moneyLogic';
import type { CloudportView } from '../../types';

interface PlayersPanelProps {
  readonly G: CloudportView;
  readonly me: string;
  readonly names: Readonly<Record<string, string>>;
  readonly avatars: Readonly<Record<string, AvatarId>>;
  readonly status: Readonly<Record<string, SeatStatus>>;
}

export const PlayersPanel = ({ G, me, names, avatars, status }: PlayersPanelProps) => {
  const actor = G.stage.kind === 'over' ? null : G.stage.actor;

  return (
    <section className="tb-panel">
      <h3>{t('players')}</h3>
      <ul className="cp-players">
        {Object.keys(G.cash).map((id) => {
          const cash = G.cash[id] ?? null;
          const all = G.allShares?.[id];
          const mortgaged = G.mortgaged[id] ?? [];
          return (
            <li key={id} className={`cp-player tb-p${id} ${actor === id ? 'tb-active' : ''}`}>
              <strong className="tb-who"><AvatarZoom id={avatars[id] ?? 'propeller'} name={names[id] ?? id}
 labels={{ enlarge: t('enlargePawn'), close: t('close') }} /> {names[id] ?? id}{id === me ? ` ${t('you')}` : ''}<SeatTag status={status[id] ?? null} labels={{ quit: t('seat.quit'), offline: t('seat.offline') }} /></strong>
              {G.admiral === id && <span className="tb-badge">{t('admiral')}</span>}
              <span>
                <img className="cp-cargo-img" src={florinSprite()} alt="" loading="lazy" />
                {t('cash', { n: cash === null ? t('secret') : t('florins', { n: cash }) })}
              </span>
              <span>{t('agents', { n: G.agents[id] ?? 0 })}</span>
              <span className="tb-muted">{t('hidden', { n: G.hiddenShares[id] ?? 0 })}</span>
              {mortgaged.length > 0 && (
                <span className="tb-muted">{t('mortgagedList', { list: mortgaged.map((c) => t(`cargo.${c}`)).join(', ') })}</span>
              )}
              {all && cash !== null && <strong>{t('fortune', { n: fortune(cash, all, G.track) })}</strong>}
            </li>
          );
        })}
      </ul>
    </section>
  );
};
