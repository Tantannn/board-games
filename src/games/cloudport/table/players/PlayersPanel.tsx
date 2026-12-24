import type { SeatStatus } from '@/lib';
import { AvatarZoom, Collapsible, SeatTag, type AvatarId } from '@/ui';
import { florinSprite } from '../../assets';
import { t } from '../../messages';
import { standingsOf } from '../../rules/standingsLogic';
import type { CloudportView } from '../../types';
import { STAT_ICON } from '../icons';

interface PlayersPanelProps {
  readonly G: CloudportView;
  readonly me: string;
  readonly names: Readonly<Record<string, string>>;
  readonly avatars: Readonly<Record<string, AvatarId>>;
  readonly status: Readonly<Record<string, SeatStatus>>;
}

/** Players ranked by net worth, from public data only. */
export const PlayersPanel = ({ G, me, names, avatars, status }: PlayersPanelProps) => {
  const actor = G.stage.kind === 'over' ? null : G.stage.actor;

  return (
    <Collapsible title={t('players')} className="cp-live">
      <ol data-tour="players" className="cp-players">
        {standingsOf(G, me).map((s, i) => (
          <li key={s.id} className={`cp-player tb-p${s.id} ${actor === s.id ? 'tb-active' : ''}`}>
            <span className="cp-rank" aria-hidden="true">{i === 0 ? STAT_ICON.leader : i + 1}</span>
            <strong className="cp-pname tb-who"><AvatarZoom seat={s.id} id={avatars[s.id] ?? 'propeller'} name={names[s.id] ?? s.id}
              labels={{ enlarge: t('enlargePawn'), close: t('close') }} /> {names[s.id] ?? s.id}{s.id === me ? ` ${t('you')}` : ''}<SeatTag status={status[s.id] ?? null} labels={{ quit: t('seat.quit'), offline: t('seat.offline') }} /></strong>
            <span className="cp-worth" title={s.netWorth === null ? t('netWorthSecret') : t('networth', { n: s.netWorth })}>
              {s.netWorth === null ? t('secret') : s.netWorth}
            </span>
            <span className="cp-chips">
              {G.admiral === s.id && <span className="tb-badge"><span aria-hidden="true">{STAT_ICON.admiral}</span> {t('admiral')}</span>}
              <span className="cp-chip">
                <img className="cp-cargo-img" src={florinSprite()} alt="" loading="lazy" />
                {t('cash', { n: s.cash === null ? t('secret') : t('florins', { n: s.cash }) })}
              </span>
              <span className="cp-chip"><span aria-hidden="true">{STAT_ICON.shares}</span> {t(s.estimated ? 'assetsEstimated' : 'assets', { n: s.assets })}</span>
              {s.mortgages > 0 && <span className="cp-chip"><span aria-hidden="true">{STAT_ICON.mortgage}</span> {t('mortgageCount', { n: s.mortgages })}</span>}
              {(G.hiddenShares[s.id] ?? 0) > 0 && <span className="cp-chip">{t('hidden', { n: G.hiddenShares[s.id] ?? 0 })}</span>}
              {(G.mortgaged[s.id] ?? []).length > 0 && (
                <span className="cp-chip">{t('mortgagedList', { list: (G.mortgaged[s.id] ?? []).map((c) => t(`cargo.${c}`)).join(', ') })}</span>
              )}
              <span className="cp-chip"><span aria-hidden="true">{STAT_ICON.agents}</span> {t('agents', { n: G.agents[s.id] ?? 0 })}</span>
            </span>
          </li>
        ))}
      </ol>
      <p className="tb-muted">{t('standingsHint')}</p>
    </Collapsible>
  );
};
