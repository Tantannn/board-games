import { describe, expect, it } from 'vitest';
import type { LobbyAPI } from 'boardgame.io';
import { CODE_LENGTH, randomRoomCode } from '@/lib';
import { STALE_MS } from '../../api/presence';
import { openRooms,parseRoomCode, parseRoomGame } from '../roomsLogic';

const NOW = 1_000_000;

const match = (matchID: string, names: (string | undefined)[], createdAt: number, over = false, seenAt = NOW): LobbyAPI.Match => ({
  matchID,
  gameName: 'x',
  createdAt,
  updatedAt: createdAt,
  players: names.map((name, id) => (name ? { id, name, data: { seenAt } } : { id })),
  ...(over ? { gameover: {} } : {}),
});

describe('openRooms', () => {
  it('keeps unfinished rooms with a free seat, newest first', () => {
    const rooms = openRooms([
      match('old', ['A', undefined], 1),
      match('full', ['A', 'B'], 2),
      match('done', ['A', undefined], 3, true),
      match('new', [undefined, undefined, 'C'], 4),
      match('left', ['A', undefined], 5, false, NOW - STALE_MS),
      match('nobody', [undefined, undefined], 6),
    ], NOW);
    expect(rooms.map((r) => r.matchID)).toEqual(['new', 'old']);
    expect(rooms[0]).toEqual({ matchID: 'new', gameId: 'x', names: ['C'], total: 3 });
  });
});

describe('parseRoomCode', () => {
  it('reads a bare code, case-insensitively', () => {
    expect(parseRoomCode(' k3f9a ')).toBe('K3F9A');
  });
  it('reads a pasted link', () => {
    expect(parseRoomCode('http://x.com/?game=caravan&match=K3F9A')).toBe('K3F9A');
    expect(parseRoomCode('https://x.com/?game=caravan&match=AbCdEfGhIjK')).toBe('AbCdEfGhIjK');
  });
  it('returns null for empty input', () => {
    expect(parseRoomCode('   ')).toBeNull();
  });
});

describe('parseRoomGame', () => {
  it('finds the game in a link, not in a bare code', () => {
    expect(parseRoomGame('http://x.com/?game=caravan&match=K3F9A')).toBe('caravan');
    expect(parseRoomGame('K3F9A')).toBeNull();
  });
});

describe('randomRoomCode', () => {
  it('makes a short code without look-alike characters', () => {
    const code = randomRoomCode();
    expect(code).toHaveLength(CODE_LENGTH);
    expect(code).toMatch(/^[A-HJ-NP-Z2-9]+$/);
  });
});
