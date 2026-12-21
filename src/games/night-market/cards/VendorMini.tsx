import { VENDOR_ICON } from '../constants';
import { t } from '../messages';
import type { VendorType } from '../types';
import { countVendors } from './vendorLogic';

interface VendorMiniProps {
  readonly vendors: readonly VendorType[];
}

// One-line hand summary for other players: icon + count per food.
export const VendorMini = ({ vendors }: VendorMiniProps) => {
  const groups = countVendors(vendors);

  if (groups.length === 0) return <span className="nm-muted">{t('handEmpty')}</span>;

  return (
    <span className="nm-mini">
      {groups.map(({ vendor, count }) => (
        <span key={vendor} title={t(`vendor.${vendor}`)}>
          <span aria-hidden="true">{VENDOR_ICON[vendor]}</span>
          <span className="nm-sr-only">{t(`vendor.${vendor}`)}</span>
          {count}
        </span>
      ))}
    </span>
  );
};
