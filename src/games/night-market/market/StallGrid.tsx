import { VENDOR_ICON } from '../constants';
import type { Stall } from '../types';
import { MARKET } from './marketLayout';

interface StallGridProps {
  readonly stalls: readonly Stall[];
  readonly highlighted: ReadonlySet<number>;
  readonly onStallClick: (i: number) => void;
}

export const StallGrid = ({ stalls, highlighted, onStallClick }: StallGridProps) => (
  <div className="nm-grid" style={{ gridTemplateColumns: `repeat(${MARKET.cols}, 1fr)` }}>
    {MARKET.cells.map((i, cell) => {
      const s = i === null ? undefined : stalls[i];
      if (i === null || !s) return <div key={`alley-${cell}`} className="nm-alley" aria-hidden="true" />;
      return (
        <button
          key={i}
          type="button"
          className={`nm-stall ${s.owner === null ? '' : `nm-owner-${s.owner}`} ${highlighted.has(i) ? 'nm-picked' : ''}`}
          aria-label={`Stall ${i + 1}, block ${MARKET.blockOf[i]}${s.owner === null ? '' : `, player ${s.owner}`}${s.vendor ? `, ${s.vendor}` : ''}`}
          onClick={() => onStallClick(i)}
        >
          <span className="nm-stall-num">{i + 1}</span>
          {s.vendor ? VENDOR_ICON[s.vendor] : ''}
        </button>
      );
    })}
  </div>
);
