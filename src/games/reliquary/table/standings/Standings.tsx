import { Collapsible } from '@/ui';
import { t } from '../../messages';
import { rankStandings } from '../../rules/standingsLogic';
import type { ReliquaryView } from '../../types';
import { ICON } from '../icons';

interface StandingsProps {
  readonly G: ReliquaryView;
  readonly me: string;
  readonly names: Readonly<Record<string, string>>;
}

/** Ranked cards built only from public data; hidden cash stays hidden. */
export const Standings = ({ G, me, names }: StandingsProps) => {
  const ranked = rankStandings(Object.keys(G.cash), G.cash, G.won, G.board, G.played);
  return (
    <Collapsible title={t('standings')} className="rq-live">
      <ol className="rq-live-list">
        {ranked.map((r, i) => (
          <li key={r.id} className={`rq-live-card tb-p${r.id}`}>
            <span className="rq-live-rank">{i === 0 ? ICON.crown : i + 1}</span>
            <span className="rq-live-name tb-who">{names[r.id] ?? r.id}{r.id === me ? ` ${t('you')}` : ''}</span>
            <span className="rq-live-total">{r.total === null ? t('secret') : r.total}</span>
            <span className="rq-live-parts">
              <span className="rq-part"><span aria-hidden="true">{ICON.cash}</span> {t('cash')} {r.cash ?? t('secret')}</span>
              <span className="rq-part"><span aria-hidden="true">{ICON.relics}</span> {t('relics', { n: r.relics })}</span>
            </span>
          </li>
        ))}
      </ol>
      <p className="tb-muted">{t('standHint')}</p>
    </Collapsible>
  );
};
