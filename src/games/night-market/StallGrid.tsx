import { GRID_COLS, VENDOR_ICON } from './constants';
import type { Stall } from './types';

interface StallGridProps {
  readonly stalls: readonly Stall[];
  readonly highlighted: ReadonlySet<number>;
  readonly onStallClick: (i: number) => void;
}

export const StallGrid = ({ stalls, highlighted, onStallClick }: StallGridProps) => (
  <div className="nm-grid" style={{ gridTemplateColumns: `repeat(${GRID_COLS}, 1fr)` }}>
    {stalls.map((s, i) => (
      <button
        key={i}
        type="button"
        className={`nm-stall ${s.owner === null ? '' : `nm-owner-${s.owner}`} ${highlighted.has(i) ? 'nm-picked' : ''}`}
        aria-label={`Stall ${i + 1}${s.owner === null ? '' : `, player ${s.owner}`}${s.vendor ? `, ${s.vendor}` : ''}`}
        onClick={() => onStallClick(i)}
      >
        <span className="nm-stall-num">{i + 1}</span>
        {s.vendor ? VENDOR_ICON[s.vendor] : ''}
      </button>
    ))}
  </div>
);
