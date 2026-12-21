import { VENDOR_ICON } from '../constants';
import { t } from '../messages';
import type { Stall } from '../types';
import { MARKET } from './marketLayout';

interface StallGridProps {
  readonly stalls: readonly Stall[];
  readonly highlighted: ReadonlySet<number>;
  readonly names: Readonly<Record<string, string>>;
  readonly onStallClick: (i: number) => void;
}

const stallLabel = (i: number, s: Stall, names: Readonly<Record<string, string>>): string =>
  t('stallLabel', { n: i + 1, block: MARKET.blockOf[i] ?? '' }) +
  (s.owner === null ? '' : t('stallOwner', { name: names[s.owner] ?? s.owner })) +
  (s.vendor ? t('stallVendor', { vendor: t(`vendor.${s.vendor}`) }) : '');

export const StallGrid = ({ stalls, highlighted, names, onStallClick }: StallGridProps) => (
  <div className="nm-grid" style={{ gridTemplateColumns: `repeat(${MARKET.cols}, 1fr)` }}>
    {MARKET.cells.map((i, cell) => {
      const s = i === null ? undefined : stalls[i];
      if (i === null || !s) return <div key={`alley-${cell}`} className="nm-alley" aria-hidden="true" />;
      return (
        <button
          key={i}
          type="button"
          className={`nm-stall ${s.owner === null ? '' : `nm-owner-${s.owner}`} ${highlighted.has(i) ? 'nm-picked' : ''}`}
          aria-label={stallLabel(i, s, names)}
          onClick={() => onStallClick(i)}
        >
          <span className="nm-stall-num">{i + 1}</span>
          {s.vendor ? VENDOR_ICON[s.vendor] : ''}
        </button>
      );
    })}
  </div>
);
