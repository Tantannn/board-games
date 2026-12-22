import type { CSSProperties } from 'react';
import { VENDOR_ICON } from '../constants';
import { t } from '../messages';
import type { Stall } from '../types';
import { MARKET } from './marketLayout';
import { Pressable } from '@/ui';

interface StallGridProps {
  readonly stalls: readonly Stall[];
  readonly highlighted: ReadonlySet<number>;
  readonly fresh: ReadonlySet<number>;
  /** Plots I was dealt and may still keep (claim stage). */
  readonly candidates: ReadonlySet<number>;
  readonly names: Readonly<Record<string, string>>;
  readonly onStallClick: (i: number) => void;
  readonly onStallInspect: (i: number) => void;
}

const stallLabel = (i: number, s: Stall, names: Readonly<Record<string, string>>): string =>
  t('stallLabel', { n: i + 1, block: MARKET.blockOf[i] ?? '' }) +
  (s.owner === null ? '' : t('stallOwner', { name: names[s.owner] ?? s.owner })) +
  (s.vendor ? t('stallVendor', { vendor: t(`vendor.${s.vendor}`) }) : '');

const stallClass = (s: Stall, picked: boolean, isFresh: boolean, candidate: boolean): string =>
  ['nm-stall', s.owner === null ? '' : `nm-owned nm-owner-${s.owner}`, picked ? 'nm-picked' : '', isFresh ? 'nm-fresh' : '', candidate ? 'nm-candidate' : '']
    .filter(Boolean)
    .join(' ');

// Grid size comes from the parsed map; CSS scales it to fit the board area.
const GRID_VARS: CSSProperties & Record<'--cols' | '--rows', number> = { '--cols': MARKET.cols, '--rows': MARKET.rows };

export const StallGrid = ({ stalls, highlighted, fresh, candidates, names, onStallClick, onStallInspect }: StallGridProps) => (
  <div className="nm-grid" style={GRID_VARS}>
    {MARKET.cells.map((i, cell) => {
      const s = i === null ? undefined : stalls[i];
      if (i === null || !s) return <div key={`alley-${cell}`} className="nm-alley" aria-hidden="true" />;
      return (
        <Pressable
          key={i}
          className={stallClass(s, highlighted.has(i), fresh.has(i), candidates.has(i))}
          aria-label={stallLabel(i, s, names)}
          onClick={() => {
            onStallInspect(i);
            onStallClick(i);
          }}
          onMouseEnter={() => onStallInspect(i)}
          onFocus={() => onStallInspect(i)}
        >
          <span className="nm-stall-num">{i + 1}</span>
          {/* key by vendor: the icon remounts (and pops) when a vendor lands */}
          <span key={s.vendor ?? 'empty'} className="nm-stall-icon">{s.vendor ? VENDOR_ICON[s.vendor] : ''}</span>
        </Pressable>
      );
    })}
  </div>
);
