import type { LogEvent } from '../types';

/** `index` is the position in the log: a stable React key. */
export interface LogEntry { readonly event: LogEvent; readonly index: number }

export interface LogNight {
  readonly night: number;
  readonly entries: LogEntry[];
}

/** Events grouped under the night they belong to, chronological. */
export const groupLog = (log: readonly LogEvent[]): LogNight[] => {
  const nights: LogNight[] = [];
  log.forEach((event, index) => {
    if (event.kind === 'dealt') nights.push({ night: event.night, entries: [] });
    const current = nights[nights.length - 1] ?? (nights.push({ night: 1, entries: [] }), nights[0]);
    current?.entries.push({ event, index });
  });
  return nights;
};
