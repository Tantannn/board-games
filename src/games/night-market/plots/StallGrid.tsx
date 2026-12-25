import type { CSSProperties } from 'react';
import { boardSprite, stallSprite } from '../assets';
import { BOARD_RATIO, PLOT_SIZE, plotBox } from './boardCoords';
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
  /** My empty plots while I hold a stall tile to place. */
  readonly open: ReadonlySet<number>;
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

const BOARD_VARS: CSSProperties & Record<'--ratio', number> = { '--ratio': BOARD_RATIO };

const boxStyle = (i: number): CSSProperties => {
  const [row, col] = MARKET.posOf[i] ?? [0, 0];
  const { left, top } = plotBox(MARKET.blockOf[i] ?? '', row, col);
  return { left: `${left}%`, top: `${top}%`, width: `${PLOT_SIZE.w}%`, height: `${PLOT_SIZE.h}%` };
};

export const StallGrid = ({ stalls, highlighted, fresh, candidates, open, names, onStallClick, onStallInspect }: StallGridProps) => (
  <div className="nm-grid" style={BOARD_VARS}>
    <img className="nm-board-img" src={boardSprite()} alt="" draggable={false} />
    {stalls.map((s, i) => (
        <Pressable
          key={i}
          style={boxStyle(i)}
          data-hint={open.has(i) ? 'lot' : undefined}
          className={stallClass(s, highlighted.has(i), fresh.has(i), candidates.has(i))}
          aria-label={stallLabel(i, s, names)}
          onClick={() => {
            onStallInspect(i);
            onStallClick(i);
          }}
          onMouseEnter={() => onStallInspect(i)}
          onFocus={() => onStallInspect(i)}
        >
          {s.vendor && <span className="nm-stall-num">{i + 1}</span>}
          {/* key by vendor: the icon remounts (and pops) when a vendor lands */}
          <span key={s.vendor ?? 'empty'} className="nm-stall-icon">{s.vendor ? <img src={stallSprite(s.vendor)} alt="" /> : null}</span>
        </Pressable>
    ))}
  </div>
);
