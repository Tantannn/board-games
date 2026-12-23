import { avatarSprite } from './avatars';
import type { AvatarId } from './avatarLogic';

interface AvatarProps {
  readonly id: AvatarId;
  /** Accessible name; empty marks the picture decorative. */
  readonly label?: string;
  readonly className?: string;
}

export const Avatar = ({ id, label = '', className = '' }: AvatarProps) => (
  <img className={`ui-avatar ${className}`} src={avatarSprite(id)} alt={label} draggable={false} />
);
