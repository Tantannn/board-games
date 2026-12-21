export interface Seat {
  readonly playerID: string;
  readonly credentials: string;
}

// Per-match seat credentials from boardgame.io, not a login token (see CLAUDE.md).
const key = (matchID: string) => `seat:${matchID}`;

const isSeat = (v: unknown): v is Seat =>
  typeof v === 'object' && v !== null &&
  'playerID' in v && typeof v.playerID === 'string' &&
  'credentials' in v && typeof v.credentials === 'string';

const parseJson = (raw: string): unknown => {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

export const loadSeat = (matchID: string): Seat | null => {
  const raw = localStorage.getItem(key(matchID));
  if (raw === null) return null;
  const v = parseJson(raw);
  return isSeat(v) ? v : null;
};

export const saveSeat = (matchID: string, seat: Seat): void =>
  localStorage.setItem(key(matchID), JSON.stringify(seat));
