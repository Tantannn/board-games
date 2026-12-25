import { describe, expect, it } from 'vitest';
import { CHAT_MAX_LENGTH } from '@/lib';
import { toChatLine } from '../chat/chatLogic';

const message = (payload: unknown) => ({ id: 'a', sender: '1', payload });

describe('toChatLine', () => {
  it('keeps trimmed text', () => {
    expect(toChatLine(message({ text: '  hi ' }))).toEqual({ id: 'a', sender: '1', text: 'hi' });
  });

  it('drops emotes, blanks and junk', () => {
    for (const payload of [{ emote: '👍' }, { text: '   ' }, { text: 3 }, 'hi', null]) {
      expect(toChatLine(message(payload))).toBeNull();
    }
  });

  it('caps the length of what a client sends', () => {
    expect(toChatLine(message({ text: 'x'.repeat(999) }))?.text).toHaveLength(CHAT_MAX_LENGTH);
  });
});
