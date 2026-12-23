import { t } from '../messages';
import type { VendorType } from '../types';
import { countVendors } from './vendorLogic';
import { VendorIcon } from './VendorIcon';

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
        <span key={vendor}>
          <VendorIcon vendor={vendor} zoom />
          {count}
        </span>
      ))}
    </span>
  );
};
