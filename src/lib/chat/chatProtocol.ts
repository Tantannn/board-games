import { cleanPlayerName } from '../playerName';

export const CHAT_MAX_LENGTH = 200;
export const GLOBAL_CHAT_NAMESPACE = '/global-chat';
/** Lines the server keeps for people who connect later (in memory: a restart clears them). */
export const GLOBAL_CHAT_HISTORY = 50;
const MIN_GAP_MS = 500;

export interface ChatLine {
  readonly id: string;
  /** Table chat: a seat id. Global chat: the author's name (survives a reconnect; two people with one name look alike). */
  readonly sender: string;
  readonly text: string;
}

/** Text to send, or null when there is nothing to say. */
export const cleanChatText = (raw: string): string | null => raw.trim().slice(0, CHAT_MAX_LENGTH) || null;

/** Unchecked client payload in, a safe line body out. */
export const parseSay = (payload: unknown): Omit<ChatLine, 'id'> | null => {
  if (typeof payload !== 'object' || payload === null || !('name' in payload) || !('text' in payload)) return null;
  if (typeof payload.name !== 'string' || typeof payload.text !== 'string') return null;
  const sender = cleanPlayerName(payload.name);
  const text = cleanChatText(payload.text);
  return sender === null || text === null ? null : { sender, text };
};

export const canSendNow = (lastAt: number, now: number): boolean => now - lastAt >= MIN_GAP_MS;

/** Adds the lines not seen yet, so a history replay after a reconnect only fills the gap. */
export const mergeLines = (lines: readonly ChatLine[], incoming: readonly ChatLine[]): readonly ChatLine[] => {
  const known = new Set(lines.map((l) => l.id));
  return [...lines, ...incoming.filter((l) => !known.has(l.id))];
};
