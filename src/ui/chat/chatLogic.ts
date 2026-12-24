export const CHAT_MAX_LENGTH = 200;

export interface ChatLine {
  readonly id: string;
  readonly sender: string;
  readonly text: string;
}

/** Text to send, or null when there is nothing to say. */
export const cleanChatText = (raw: string): string | null => raw.trim().slice(0, CHAT_MAX_LENGTH) || null;

/** The chat channel also carries emotes and unchecked client payloads; keep only text lines. */
export const toChatLine = (m: { id: string; sender: string; payload: unknown }): ChatLine | null => {
  const p = m.payload;
  if (typeof p !== 'object' || p === null || !('text' in p) || typeof p.text !== 'string') return null;
  const text = cleanChatText(p.text);
  return text === null ? null : { id: m.id, sender: m.sender, text };
};
