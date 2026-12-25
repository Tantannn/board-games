export const PLAYER_NAME_MAX = 20;
const KEY = 'playerName';

export const cleanPlayerName = (raw: string): string | null => raw.trim().slice(0, PLAYER_NAME_MAX).trim() || null;

/** The name picked once in this browser; used for seats and global chat. */
export const loadPlayerName = (): string | null => {
  try {
    return cleanPlayerName(localStorage.getItem(KEY) ?? '');
  } catch {
    return null; // storage blocked (private mode, sandbox)
  }
};

export const savePlayerName = (name: string): void => {
  try {
    localStorage.setItem(KEY, name);
  } catch {
    // storage blocked: the name lasts until reload
  }
};
