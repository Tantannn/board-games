import { describe, expect, it } from 'vitest';
import { AVATAR_IDS, chosenAvatar, firstFreeAvatar, lostAvatarTie, seatAvatars, takenAvatars } from '../avatarLogic';

describe('avatars', () => {
  it('reads only valid choices', () => {
    expect(chosenAvatar({ avatar: 'wings' })).toBe('wings');
    expect(chosenAvatar({ avatar: 'dragon' })).toBeNull();
    expect(chosenAvatar(undefined)).toBeNull();
  });

  it('keeps chosen avatars and gives the others distinct unused ones', () => {
    const out = seatAvatars(['0', '1', '2'], [
      { id: 0, data: { avatar: 'propeller' } }, { id: 1 }, { id: 2, data: { avatar: 'wings' } },
    ]);
    expect(out).toEqual({ '0': 'propeller', '1': 'stargazer', '2': 'wings' });
  });

  it('lists taken avatars apart from the asker, and picks the first free', () => {
    const seats = [{ id: 0, data: { avatar: 'propeller' } }, { id: 1, data: { avatar: 'wings' } }];
    expect([...takenAvatars(seats, '1')]).toEqual(['propeller']);
    expect(firstFreeAvatar(takenAvatars(seats))).toBe('stargazer');
  });

  it('the higher seat loses a same-avatar tie', () => {
    const seats = [{ id: 0, data: { avatar: 'wings' } }, { id: 1, data: { avatar: 'wings' } }, { id: 2, data: { avatar: 'jetpack' } }];
    expect(lostAvatarTie(seats, '1')).toBe(true);
    expect(lostAvatarTie(seats, '0')).toBe(false);
    expect(lostAvatarTie(seats, '2')).toBe(false);
  });

  it('stops switching once every pawn is taken (9+ seats)', () => {
    const seats = [...AVATAR_IDS, AVATAR_IDS[0]].map((avatar, id) => ({ id, data: { avatar } }));
    expect(lostAvatarTie(seats, String(AVATAR_IDS.length))).toBe(false);
  });

  it('never fails with more seats than avatars', () => {
    const ids = Array.from({ length: AVATAR_IDS.length + 2 }, (_, i) => String(i));
    expect(Object.keys(seatAvatars(ids, undefined))).toHaveLength(ids.length);
  });
});
