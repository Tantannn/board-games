import { cleanChatText, type ChatLine } from '@/lib';

/** The chat channel also carries emotes and unchecked client payloads; keep only text lines. */
export const toChatLine = (m: { id: string; sender: string; payload: unknown }): ChatLine | null => {
  const p = m.payload;
  if (typeof p !== 'object' || p === null || !('text' in p) || typeof p.text !== 'string') return null;
  const text = cleanChatText(p.text);
  return text === null ? null : { id: m.id, sender: m.sender, text };
};
