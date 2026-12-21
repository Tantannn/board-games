import { t } from '../messages';
import { MARKET } from '../market/marketLayout';
import { nightlyIncome } from '../scoring/scoringLogic';
import type { NightMarketState } from '../types';

interface PlayersPanelProps {
  readonly G: NightMarketState;
  readonly me: string;
  readonly names: Readonly<Record<string, string>>;
}

export const PlayersPanel = ({ G, me, names }: PlayersPanelProps) => {
  const stallCount = (id: string) => G.stalls.filter((s) => s.owner === id).length;
  const ranked = Object.entries(G.players).sort(([, a], [, b]) => b.coins - a.coins);
  const income = nightlyIncome(G.stalls, MARKET.neighbours);

  return (
    <section className="nm-panel">
      <h3>{t('players')}</h3>
      <ul className="nm-players">
        {ranked.map(([id, p]) => (
          <li key={id} className={`nm-player nm-owner-${id}`}>
            <span className="nm-swatch" aria-hidden="true" />
            <span className="nm-player-name">
              {names[id] ?? id} {id === me && <span className="nm-muted">{t('you')}</span>}
            </span>
            <span className="nm-muted">{t('stallsOwned', { n: stallCount(id) })}</span>
            <span className="nm-coins">
              🪙 {p.coins}
              <span className="nm-income">{t('incomeTonight', { n: income[id] ?? 0 })}</span>
            </span>
            <span aria-hidden="true">{G.ready.includes(id) ? '✓' : ''}</span>
          </li>
        ))}
      </ul>
    </section>
  );
};
