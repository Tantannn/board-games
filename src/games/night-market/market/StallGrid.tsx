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
  /** My vendors placed this phase: clicking takes them back. */
  readonly undoable: ReadonlySet<number>;
  readonly names: Readonly<Record<string, string>>;
  readonly onStallClick: (i: number) => void;
}

const stallLabel = (i: number, s: Stall, names: Readonly<Record<string, string>>): string =>
  t('stallLabel', { n: i + 1, block: MARKET.blockOf[i] ?? '' }) +
  (s.owner === null ? '' : t('stallOwner', { name: names[s.owner] ?? s.owner })) +
  (s.vendor ? t('stallVendor', { vendor: t(`vendor.${s.vendor}`) }) : '');

const stallClass = (s: Stall, picked: boolean, isFresh: boolean, canUndo: boolean): string =>
  ['nm-stall', s.owner === null ? '' : `nm-owned nm-owner-${s.owner}`, picked ? 'nm-picked' : '', isFresh ? 'nm-fresh' : '', canUndo ? 'nm-undoable' : '']
    .filter(Boolean)
    .join(' ');

// Grid size comes from the parsed map; CSS scales it to fit the board area.
const GRID_VARS: CSSProperties & Record<'--cols' | '--rows', number> = { '--cols': MARKET.cols, '--rows': MARKET.rows };

export const StallGrid = ({ stalls, highlighted, fresh, undoable, names, onStallClick }: StallGridProps) => (
  <div className="nm-grid" style={GRID_VARS}>
    {MARKET.cells.map((i, cell) => {
      const s = i === null ? undefined : stalls[i];
      if (i === null || !s) return <div key={`alley-${cell}`} className="nm-alley" aria-hidden="true" />;
      return (
        <Pressable
          key={i}
          className={stallClass(s, highlighted.has(i), fresh.has(i), undoable.has(i))}
          title={undoable.has(i) ? t('takeBack') : undefined}
          aria-label={stallLabel(i, s, names) + (undoable.has(i) ? `. ${t('takeBack')}` : '')}
          onClick={() => onStallClick(i)}
        >
          <span className="nm-stall-num">{i + 1}</span>
          {/* key by vendor: the icon remounts (and pops) when a vendor lands */}
          <span key={s.vendor ?? 'empty'} className="nm-stall-icon">{s.vendor ? VENDOR_ICON[s.vendor] : ''}</span>
        </Pressable>
      );
    })}
  </div>
);
