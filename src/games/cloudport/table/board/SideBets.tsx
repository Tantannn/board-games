import { SPOT_COST, SPOT_IDS, type SpotId } from '../../constants';
import { t } from '../../messages';
import { spotPrice } from '../../rules/placeLogic';
import type { CloudportView } from '../../types';
import { Pressable } from '@/ui';

interface SideBetsProps {
  readonly G: CloudportView;
  readonly names: Readonly<Record<string, string>>;
  readonly cash: number | null;
  readonly onPlace: (spot: SpotId) => void;
}

export const SideBets = ({ G, names, cash, onPlace }: SideBetsProps) => (
  <section className="tb-panel">
    <h3>{t('bets')}</h3>
    <div className="cp-spots">
      {SPOT_IDS.map((spot) => {
        const owner = G.spots[spot];
        const price = cash === null ? null : spotPrice(G.spots, spot, cash);
        const label = t(`spot.${spot}`);
        return (
          <Pressable key={spot} className={`cp-spot ${price === null ? '' : 'cp-open'}`} disabled={price === null}
            aria-label={price === null ? undefined : t('takeSpot', { spot: label, n: price })} onClick={() => onPlace(spot)}>
            <strong>{label} · {t('florins', { n: SPOT_COST[spot] })}</strong>
            {owner === null
              ? <span className="tb-muted">{t(`hint.${spot}`)}</span>
              : <span className={`tb-who tb-p${owner}`}>{names[owner] ?? owner}</span>}
          </Pressable>
        );
      })}
    </div>
  </section>
);
