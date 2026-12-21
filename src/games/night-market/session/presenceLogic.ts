export type Presence = Readonly<Record<string, boolean>>;

export interface PresenceChange {
  readonly id: string;
  readonly online: boolean;
}

/**
 * Players whose online state flipped since the last snapshot. None for the first snapshot,
 * and a first-ever connection is not a "came back" (`everOnline` = ids seen online before `prev`).
 */
export const presenceChanges = (prev: Presence | null, next: Presence, everOnline: ReadonlySet<string>): PresenceChange[] => {
  if (prev === null) return [];
  return Object.entries(next)
    .filter(([id, online]) => id in prev && prev[id] !== online)
    .filter(([id, online]) => !online || everOnline.has(id))
    .map(([id, online]) => ({ id, online }));
};

interface SeatInfo {
  readonly id: number;
  readonly isConnected?: boolean | undefined;
}

// boardgame.io matchData: isConnected is undefined until a seat first connects; treat that as offline.
export const presenceFromMatch = (matchData: readonly SeatInfo[] | undefined): Presence =>
  Object.fromEntries((matchData ?? []).map((m) => [String(m.id), m.isConnected === true]));
