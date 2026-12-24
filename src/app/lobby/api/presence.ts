/** A waiting player reports in this often. */
export const HEARTBEAT_MS = 15_000;
/** Generous: browsers slow timers in background tabs to about once a minute. */
export const STALE_MS = 150_000;

/** True when the seat data carries a heartbeat from the last `STALE_MS`. */
export const isLive = (data: unknown, now: number): boolean =>
  typeof data === 'object' && data !== null && 'seenAt' in data &&
  typeof data.seenAt === 'number' && now - data.seenAt < STALE_MS;
