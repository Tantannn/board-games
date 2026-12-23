interface SeatInfo {
  readonly id: number | string;
  readonly isConnected?: boolean | undefined;
}

export type SeatStatus = 'quit' | 'offline' | null;

/**
 * Per seat: 'quit' if the player left the game, 'offline' if their connection dropped, else null.
 * boardgame.io leaves isConnected undefined until a seat first connects, so a seat with no
 * matchData entry at all counts as online (spectators / local tests have none).
 */
export const seatStatus = (
  ids: readonly string[],
  seats: readonly SeatInfo[] | undefined,
  left: readonly string[] = [],
): Record<string, SeatStatus> =>
  Object.fromEntries(
    ids.map((id) => {
      if (left.includes(id)) return [id, 'quit'] as const;
      const seat = seats?.find((s) => String(s.id) === id);
      return [id, seat !== undefined && seat.isConnected !== true ? 'offline' : null] as const;
    }),
  );
