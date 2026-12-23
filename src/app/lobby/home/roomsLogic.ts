import type { LobbyAPI } from 'boardgame.io';
import { CODE_LENGTH } from '@/lib';

export interface OpenRoom {
  readonly matchID: string;
  readonly names: readonly string[];
  readonly total: number;
}

/** A waiting room: not finished and at least one seat free. Newest first. */
export const openRooms = (matches: readonly LobbyAPI.Match[]): readonly OpenRoom[] =>
  matches
    .filter((m) => !m.gameover && m.players.some((p) => !p.name))
    .sort((a, b) => b.createdAt - a.createdAt)
    .map((m) => ({
      matchID: m.matchID,
      names: m.players.flatMap((p) => (p.name ? [p.name] : [])),
      total: m.players.length,
    }));

/** Accepts a bare code or a pasted room link; returns the match id, or null if empty. */
/** The game named by a pasted room link, if any. */
export const parseRoomGame = (input: string): string | null => /[?&]game=([^&#\s]+)/.exec(input)?.[1] ?? null;

export const parseRoomCode = (input: string): string | null => {
  const text = input.trim();
  if (text === '') return null;
  const fromLink = /[?&]match=([^&#\s]+)/.exec(text)?.[1];
  const raw = fromLink ?? text;
  // Short codes are case-insensitive; long legacy ids are case-sensitive.
  return raw.length <= CODE_LENGTH ? raw.toUpperCase() : raw;
};
