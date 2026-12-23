import { MARKET } from '../plots/marketLayout';
import { STAND_ICON } from '../icons';
import { t } from '../messages';
import { standingsOf } from '../scoring/standingsLogic';
import type { NightMarketView } from '../types';
import { Collapsible } from '@/ui';

interface LiveStandingsProps {
  readonly G: NightMarketView;
  readonly me: string;
  readonly names: Readonly<Record<string, string>>;
  readonly over: boolean;
}

/** Ranked player cards built only from public view data (other players' coins stay secret). */
export const LiveStandings = ({ G, me, names, over }: LiveStandingsProps) => (
  <Collapsible title={t('standings')} className="nm-live">
    <ol className="nm-live-list">
      {standingsOf(G, MARKET.neighbours, over).map((r, i) => (
        <li key={r.id} className={`nm-live-card nm-owner-${r.id}`}>
          <span className="nm-live-rank">{i === 0 ? STAND_ICON.lead : i + 1}</span>
          <span className="nm-live-name">{names[r.id] ?? r.id}{r.id === me ? ` ${t('you')}` : ''}</span>
          <span className="nm-live-total">
            <span aria-hidden="true">{STAND_ICON.coins}</span> {r.coins === null ? t('standSecret') : t('standCoins', { n: r.coins })}
          </span>
          <span className="nm-live-parts">
            <span className="nm-part"><span aria-hidden="true">{STAND_ICON.income}</span> {t('standIncome', { n: r.income })}</span>
            <span className="nm-part"><span aria-hidden="true">{STAND_ICON.stalls}</span> {t('standStalls', { built: r.built, plots: r.plots })}</span>
            {r.projected !== null && !over && (
              <span className="nm-part"><span aria-hidden="true">{STAND_ICON.projected}</span> {t('standProjected', { n: r.projected })}</span>
            )}
          </span>
        </li>
      ))}
    </ol>
    <p className="nm-muted">{t('standingsHint')}</p>
  </Collapsible>
);
