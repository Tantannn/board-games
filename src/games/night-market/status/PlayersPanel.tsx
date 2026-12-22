import { t } from '../messages';
import { VendorMini } from '../cards/VendorMini';
import { MARKET } from '../market/marketLayout';
import { nightlyIncome } from '../scoring/scoringLogic';
import type { NightMarketView } from '../types';
import { Button } from '@/ui';

interface PlayersPanelProps {
  readonly G: NightMarketView;
  readonly me: string;
  readonly names: Readonly<Record<string, string>>;
  readonly presence: Readonly<Record<string, boolean>>;
  /** Set during the trade phase: start an offer to that player. */
  readonly onTradeWith?: ((id: string) => void) | undefined;
}

export const PlayersPanel = ({ G, me, names, presence, onTradeWith }: PlayersPanelProps) => {
  const stallCount = (id: string) => G.stalls.filter((s) => s.owner === id).length;
  const ranked = Object.entries(G.players);
  const builder = G.stage === 'place' ? G.placeOrder[G.placing] : G.stage === 'draw' ? G.drawOrder[G.drawing] : undefined;
  const income = nightlyIncome(G.stalls, MARKET.neighbours);

  return (
    <section className="nm-panel">
      <h3>{t('players')}</h3>
      <ul className="nm-players">
        {ranked.map(([id, p]) => (
          <li key={id} className={`nm-player nm-owner-${id} ${G.left.includes(id) ? 'nm-player-left' : ''}`}>
            <span className="nm-swatch" aria-hidden="true" />
            <span className="nm-player-name">
              {names[id] ?? id} {id === me && <span className="nm-muted">{t('you')}</span>}
              {id === G.lead && <span className="nm-badge" title={t('lead')}>👑 {t('lead')}</span>}
              {builder === id && <span className="nm-badge">{G.stage === 'draw' ? '🎴' : '🏗️'} {G.stage === 'draw' ? t('drawTitle') : t('buildTurn')}</span>}
              {(G.facedownCounts[id] ?? 0) > 0 && <span className="nm-badge">{t('facedownTag', { n: G.facedownCounts[id] ?? 0 })}</span>}
              {G.left.includes(id) && <span className="nm-badge">{t('leftTag')}</span>}
              {!G.left.includes(id) && presence[id] === false && <span className="nm-badge nm-badge-off">🔌 {t('offline')}</span>}
            </span>
            <span className="nm-muted">{t('stallsOwned', { n: stallCount(id) })}</span>
            <span className="nm-coins">
              🪙 {p.coins ?? '?'}
              <span className="nm-income">{t('incomeTonight', { n: income[id] ?? 0 })}</span>
            </span>
            <span aria-hidden="true">{G.ready.includes(id) || G.claimed.includes(id) ? '✓' : ''}</span>
            <span className="nm-player-hand">
              <VendorMini vendors={p.vendors} />
              {onTradeWith && id !== me && !G.left.includes(id) && (
                <Button size="sm" onClick={() => onTradeWith(id)}>
                  {t('tradeWith')}
                </Button>
              )}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
};
