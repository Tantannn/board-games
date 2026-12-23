import type { AvatarId } from './avatarLogic';

const FILES = import.meta.glob<string>('./*.webp', { eager: true, query: '?url', import: 'default' });

export const avatarSprite = (id: AvatarId): string => {
  const url = FILES[`./${id}.webp`];
  if (url === undefined) throw new Error(`Missing avatar: ${id}`);
  return url;
};
