export interface Seat {
  playerID: string;
  credentials: string;
}

// Per-match seat credentials from boardgame.io (not an auth token).
const key = (matchID: string) => `seat:${matchID}`;

export const loadSeat = (matchID: string): Seat | null => {
  const raw = localStorage.getItem(key(matchID));
  return raw ? (JSON.parse(raw) as Seat) : null;
};

export const saveSeat = (matchID: string, seat: Seat): void =>
  localStorage.setItem(key(matchID), JSON.stringify(seat));
