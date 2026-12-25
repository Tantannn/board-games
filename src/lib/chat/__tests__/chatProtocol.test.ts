import { describe, expect, it } from 'vitest';
import { PLAYER_NAME_MAX } from '../../playerName';
import { canSendNow, CHAT_MAX_LENGTH, mergeLines, parseSay } from '../chatProtocol';

const line = (id: string) => ({ id, sender: 'Mai', text: id });

describe('parseSay', () => {
  it('trims name and text', () => {
    expect(parseSay({ name: ' Mai ', text: '  hi ' })).toEqual({ sender: 'Mai', text: 'hi' });
  });

  it('rejects junk and blanks', () => {
    for (const payload of [null, 'x', {}, { name: 'a' }, { name: 'a', text: '  ' }, { name: ' ', text: 'x' }, { name: 1, text: 'x' }]) {
      expect(parseSay(payload)).toBeNull();
    }
  });

  it('caps lengths', () => {
    const said = parseSay({ name: 'n'.repeat(99), text: 'x'.repeat(999) });
    expect(said?.sender).toHaveLength(PLAYER_NAME_MAX);
    expect(said?.text).toHaveLength(CHAT_MAX_LENGTH);
  });
});

describe('mergeLines', () => {
  it('skips lines already shown when history is replayed', () => {
    expect(mergeLines([line('a'), line('b')], [line('b'), line('c')]).map((l) => l.id)).toEqual(['a', 'b', 'c']);
  });
});

describe('canSendNow', () => {
  it('needs a gap since the last send', () => {
    expect(canSendNow(1000, 1200)).toBe(false);
    expect(canSendNow(1000, 1500)).toBe(true);
  });
});
