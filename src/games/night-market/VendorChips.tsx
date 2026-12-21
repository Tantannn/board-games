import { VENDOR_ICON, VENDOR_TARGET } from './constants';
import type { VendorType } from './types';

interface VendorChipsProps {
  readonly vendors: readonly VendorType[];
  readonly selectedAt?: number | null;
  readonly onPick?: ((at: number) => void) | undefined;
}

export const VendorChips = ({ vendors, selectedAt = null, onPick }: VendorChipsProps) => (
  <div className="nm-chips">
    {vendors.length === 0 && <span className="nm-muted">none</span>}
    {vendors.map((v, at) => (
      <button
        key={`${v}-${at}`}
        type="button"
        className={`nm-chip ${selectedAt === at ? 'nm-chip-on' : ''}`}
        disabled={!onPick}
        title={`${v} (set of ${VENDOR_TARGET[v]})`}
        onClick={() => onPick?.(at)}
      >
        {VENDOR_ICON[v]}
      </button>
    ))}
  </div>
);
