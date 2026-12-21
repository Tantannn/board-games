import { VENDOR_COPIES, VENDOR_ICON, VENDOR_TYPES } from '../constants';
import { t } from '../messages';
import type { NightMarketState } from '../types';
import { countVendors } from '../cards/vendorLogic';

interface SupplyPanelProps {
  readonly G: NightMarketState;
}

// Public supply: cards left in the food deck (per type) and stalls nobody owns yet.
export const SupplyPanel = ({ G }: SupplyPanelProps) => {
  const left = new Map(countVendors(G.vendorBag).map((g) => [g.vendor, g.count]));
  const unclaimed = G.stalls.filter((s) => s.owner === null).length;

  return (
    <section className="nm-panel">
      <h3>{t('supply')}</h3>
      <p>{t('deckLeft', { n: G.vendorBag.length })} · {t('stallsLeft', { n: unclaimed })}</p>
      <ul className="nm-supply">
        {VENDOR_TYPES.map((v) => (
          <li key={v} title={t(`vendor.${v}`)}>
            <span aria-hidden="true">{VENDOR_ICON[v]}</span>
            <span className="nm-supply-n">{t('supplyOf', { n: left.get(v) ?? 0, total: VENDOR_COPIES })}</span>
            <span className="nm-sr-only">{t(`vendor.${v}`)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
};
