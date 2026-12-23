import { VendorIcon } from '../cards/VendorIcon';
import { VENDOR_TYPES, vendorCopies } from '../constants';
import { t } from '../messages';
import { Collapsible } from '@/ui';
import type { NightMarketView } from '../types';

interface SupplyPanelProps {
  readonly G: NightMarketView;
}

// Public supply: tiles left in the bag (per type) and plots nobody owns yet.
export const SupplyPanel = ({ G }: SupplyPanelProps) => {
  const unclaimed = G.stalls.filter((s) => s.owner === null).length;

  return (
    <Collapsible title={t('supply')}>
      <p>{t('deckLeft', { n: G.bagSize })} · {t('stallsLeft', { n: unclaimed })}</p>
      <ul className="nm-supply">
        {VENDOR_TYPES.map((v) => (
          <li key={v}>
            <VendorIcon vendor={v} zoom />
            <span className="nm-supply-name">{t(`vendor.${v}`)}</span>
            <span className="nm-supply-n">{t('supplyOf', { n: G.bagCounts[v], total: vendorCopies(v) })}</span>
          </li>
        ))}
      </ul>
    </Collapsible>
  );
};
