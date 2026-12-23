import type { SeatStatus } from '@/lib';

interface SeatTagProps {
  readonly status: SeatStatus;
  readonly labels: { readonly quit: string; readonly offline: string };
}

/** "(quit)" or "(offline)" next to a player name; nothing for a player who is here. */
export const SeatTag = ({ status, labels }: SeatTagProps) =>
  status === null ? null : <span className={`tb-seat-tag tb-seat-${status}`}> {labels[status]}</span>;
