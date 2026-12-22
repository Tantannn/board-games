import type { LogEvent } from '../../types';

/** `index` is the position in the full log: a stable React key. */
export interface LogEntry { readonly event: LogEvent; readonly index: number }

export type LogBlock =
  | { kind: 'single'; entry: LogEntry }
  // A Bell draw or ring, the bids and passes, and the winner (with any Setbacks it caused).
  | { kind: 'auction'; entries: LogEntry[]; settled: boolean };

export interface LogSeason {
  readonly season: number;
  readonly first: LogEntry | null;
  readonly blocks: LogBlock[];
}

/** Season -> blocks, chronological. The panel flips the order to show newest first. */
export const groupLog = (log: readonly LogEvent[]): LogSeason[] => {
  const seasons: LogSeason[] = [];
  log.forEach((event, index) => {
    const entry = { event, index };
    if (event.kind === 'seasonStart') {
      seasons.push({ season: event.season, first: entry, blocks: [] });
      return;
    }
    const current = seasons[seasons.length - 1] ?? (seasons.push({ season: 1, first: null, blocks: [] }), seasons[0]);
    if (!current) return;
    const last = current.blocks[current.blocks.length - 1];
    if (event.kind === 'bell' || event.kind === 'ring') {
      current.blocks.push({ kind: 'auction', entries: [entry], settled: false });
      return;
    }
    if (last?.kind === 'auction') {
      const tail = last.entries[last.entries.length - 1]?.event.kind;
      const open = !last.settled && (event.kind === 'bid' || event.kind === 'pass' || event.kind === 'won' || event.kind === 'noSale');
      const aftermath = last.settled && event.kind === 'setback' && (tail === 'won' || tail === 'setback');
      if (open || aftermath) {
        last.entries.push(entry);
        if (event.kind === 'won' || event.kind === 'noSale') last.settled = true;
        return;
      }
    }
    current.blocks.push({ kind: 'single', entry });
  });
  return seasons;
};
