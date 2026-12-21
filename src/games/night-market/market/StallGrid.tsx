import type { CSSProperties } from 'react';
import { VENDOR_ICON } from '../constants';
import { t } from '../messages';
import type { Stall } from '../types';
import { MARKET } from './marketLayout';

interface StallGridProps {
  readonly stalls: readonly Stall[];
  readonly highlighted: ReadonlySet<number>;
  readonly fresh: ReadonlySet<number>;
  readonly names: Readonly<Record<string, string>>;
  readonly onStallClick: (i: number) => void;
}

const stallLabel = (i: number, s: Stall, names: Readonly<Record<string, string>>): string =>
  t('stallLabel', { n: i + 1, block: MARKET.blockOf[i] ?? '' }) +
  (s.owner === null ? '' : t('stallOwner', { name: names[s.owner] ?? s.owner })) +
  (s.vendor ? t('stallVendor', { vendor: t(`vendor.${s.vendor}`) }) : '');

const stallClass = (s: Stall, picked: boolean, isFresh: boolean): string =>
  ['nm-stall', s.owner === null ? '' : `nm-owned nm-owner-${s.owner}`, picked ? 'nm-picked' : '', isFresh ? 'nm-fresh' : '']
    .filter(Boolean)
    .join(' ');

// Grid size comes from the parsed map; CSS scales it to fit the board area.
const GRID_VARS: CSSProperties & Record<'--cols' | '--rows', number> = { '--cols': MARKET.cols, '--rows': MARKET.rows };

export const StallGrid = ({ stalls, highlighted, fresh, names, onStallClick }: StallGridProps) => (
  <div className="nm-grid" style={GRID_VARS}>
    {MARKET.cells.map((i, cell) => {
      const s = i === null ? undefined : stalls[i];
      if (i === null || !s) return <div key={`alley-${cell}`} className="nm-alley" aria-hidden="true" />;
      return (
        <button
          key={i}
          type="button"
          className={stallClass(s, highlighted.has(i), fresh.has(i))}
          aria-label={stallLabel(i, s, names)}
          onClick={() => onStallClick(i)}
        >
          <span className="nm-stall-num">{i + 1}</span>
          <span className="nm-stall-icon">{s.vendor ? VENDOR_ICON[s.vendor] : ''}</span>
        </button>
      );
    })}
  </div>
);
