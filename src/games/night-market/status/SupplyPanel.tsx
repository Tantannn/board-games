import { VENDOR_ICON, VENDOR_TYPES, vendorCopies } from '../constants';
import { t } from '../messages';
import type { NightMarketView } from '../types';

interface SupplyPanelProps {
  readonly G: NightMarketView;
}

// Public supply: tiles left in the bag (per type) and plots nobody owns yet.
export const SupplyPanel = ({ G }: SupplyPanelProps) => {
  const unclaimed = G.stalls.filter((s) => s.owner === null).length;

  return (
    <section className="nm-panel">
      <h3>{t('supply')}</h3>
      <p>{t('deckLeft', { n: G.bagSize })} · {t('stallsLeft', { n: unclaimed })}</p>
      <ul className="nm-supply">
        {VENDOR_TYPES.map((v) => (
          <li key={v} title={t(`vendor.${v}`)}>
            <span aria-hidden="true">{VENDOR_ICON[v]}</span>
            <span className="nm-supply-n">{t('supplyOf', { n: G.bagCounts[v], total: vendorCopies(v) })}</span>
            <span className="nm-sr-only">{t(`vendor.${v}`)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
};
