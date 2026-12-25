import { stallSprite } from '../assets';
import { VENDOR_TARGET } from '../constants';
import { t } from '../messages';
import type { VendorType } from '../types';
import { countVendors } from './vendorLogic';
import { Pressable } from '@/ui';

interface VendorCardsProps {
  readonly vendors: readonly VendorType[];
  readonly selected?: VendorType | null;
  readonly onPick?: ((v: VendorType) => void) | undefined;
  readonly emptyText?: string;
}

// Food cards grouped by type: icon, name, how many, set size.
export const VendorCards = ({ vendors, selected = null, onPick, emptyText = t('none') }: VendorCardsProps) => {
  const groups = countVendors(vendors);

  if (groups.length === 0) return <p className="nm-muted">{emptyText}</p>;

  return (
    <ul className="nm-cards" data-hint={onPick ? 'tile' : undefined}>
      {groups.map(({ vendor, count }) => {
        const label = t('vendorCard', { name: t(`vendor.${vendor}`), count, size: VENDOR_TARGET[vendor] });
        return (
          <li key={vendor}>
            <Pressable className={`nm-card ${selected === vendor ? 'nm-card-on' : ''}`}
              disabled={!onPick} aria-label={label} aria-pressed={onPick ? selected === vendor : undefined}
              title={label} onClick={() => onPick?.(vendor)}>
              <img className="nm-card-icon" src={stallSprite(vendor)} alt="" loading="lazy" />
              <span className="nm-card-name">{t(`vendor.${vendor}`)}</span>
              <span className="nm-card-count">×{count}</span>
              <span className="nm-card-set">{t('setOf', { n: VENDOR_TARGET[vendor] })}</span>
            </Pressable>
          </li>
        );
      })}
    </ul>
  );
};
