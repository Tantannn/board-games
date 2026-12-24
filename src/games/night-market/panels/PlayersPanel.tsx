import { coinSprite } from '../assets';
import { t } from '../messages';
import { VendorMini } from '../cards/VendorMini';
import { MARKET } from '../plots/marketLayout';
import { nightlyIncome } from '../scoring/scoringLogic';
import type { NightMarketView } from '../types';
import { AvatarZoom, Button, Collapsible, type AvatarId } from '@/ui';

interface PlayersPanelProps {
  readonly G: NightMarketView;
  readonly me: string;
  readonly names: Readonly<Record<string, string>>;
  readonly avatars: Readonly<Record<string, AvatarId>>;
  readonly presence: Readonly<Record<string, boolean>>;
  /** Game over: the "if tonight ended now" preview no longer applies. */
  readonly over: boolean;
  /** Set during the trade phase: start an offer to that player. */
  readonly onTradeWith?: ((id: string) => void) | undefined;
}

const currentBuilder = (G: NightMarketView): string | undefined => {
  if (G.stage === 'place') return G.placeOrder[G.placing];
  if (G.stage === 'draw') return G.drawOrder[G.drawing];
  return undefined;
};

export const PlayersPanel = ({ G, me, names, avatars, presence, over, onTradeWith }: PlayersPanelProps) => {
  const stallCount = (id: string) => G.stalls.filter((s) => s.owner === id).length;
  const ranked = Object.entries(G.players);
  const builder = currentBuilder(G);
  const income = nightlyIncome(G.stalls, MARKET.neighbours);

  return (
    <Collapsible title={t('players')}>
      <ul className="nm-players">
        {ranked.map(([id, p]) => (
          <li key={id} className={`nm-player nm-owner-${id} ${G.left.includes(id) ? 'nm-player-left' : ''}`}>
            <span className="nm-swatch" aria-hidden="true" />
            <span className="nm-player-name">
              <AvatarZoom seat={id} id={avatars[id] ?? 'propeller'} name={names[id] ?? id}
 labels={{ enlarge: t('enlargePawn'), close: t('close') }} /> {names[id] ?? id} {id === me && <span className="nm-muted">{t('you')}</span>}
              {id === G.lead && <span className="nm-badge" title={t('lead')}>👑 {t('lead')}</span>}
              {builder === id && <span className="nm-badge">{G.stage === 'draw' ? '🎴' : '🏗️'} {G.stage === 'draw' ? t('drawTitle') : t('buildTurn')}</span>}
              {(G.facedownCounts[id] ?? 0) > 0 && <span className="nm-badge">{t('facedownTag', { n: G.facedownCounts[id] ?? 0 })}</span>}
              {G.left.includes(id) && <span className="nm-badge">{t('leftTag')}</span>}
              {!G.left.includes(id) && presence[id] === false && <span className="nm-badge nm-badge-off">🔌 {t('offline')}</span>}
            </span>
            <span className="nm-muted">{t('stallsOwned', { n: stallCount(id) })}</span>
            <span className="nm-coins">
              <img className="nm-coin-img" src={coinSprite()} alt="" /> {p.coins ?? '?'}
              {!over && <span className="nm-income">{t('incomeTonight', { n: income[id] ?? 0 })}</span>}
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
    </Collapsible>
  );
};
