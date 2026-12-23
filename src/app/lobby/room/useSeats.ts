import { useEffect, useState } from 'react';
import type { LobbyClient } from 'boardgame.io/client';

const POLL_MS = 2000;

export interface SeatInfo { readonly id: number; readonly name?: string | undefined; readonly data?: unknown }

export type SeatsState =
  | { readonly status: 'loading' }
  | { readonly status: 'ready'; readonly seats: readonly SeatInfo[] }
  | { readonly status: 'error' };

export const isFull = (seats: readonly SeatInfo[]): boolean => seats.every((s) => Boolean(s.name));

/** Polls who has joined, until every seat is taken. */
export const useSeats = (lobby: LobbyClient, gameId: string, matchID: string): SeatsState => {
  const [state, setState] = useState<SeatsState>({ status: 'loading' });

  useEffect(() => {
    let timer: number | undefined;
    let stopped = false;
    const poll = async () => {
      let full = false;
      try {
        const { players } = await lobby.getMatch(gameId, matchID);
        if (stopped) return;
        setState({ status: 'ready', seats: players });
        full = isFull(players);
      } catch {
        if (stopped) return;
        // Keep the last good list through a network blip.
        setState((cur) => (cur.status === 'ready' ? cur : { status: 'error' }));
      }
      if (!full) timer = window.setTimeout(() => void poll(), POLL_MS);
    };
    void poll();
    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, [lobby, gameId, matchID]);

  return state;
};
