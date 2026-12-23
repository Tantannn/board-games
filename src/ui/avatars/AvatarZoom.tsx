import { ZoomImage } from '../ZoomImage';
import { avatarSprite } from './avatars';
import type { AvatarId } from './avatarLogic';

interface AvatarZoomProps {
  readonly id: AvatarId;
  /** Player name, shown under the large pawn. */
  readonly name: string;
  readonly labels: { readonly enlarge: string; readonly close: string };
}

/** A player's pawn; click it to see it large. */
export const AvatarZoom = ({ id, name, labels }: AvatarZoomProps) => (
  <ZoomImage className="ui-avatar" src={avatarSprite(id)} alt={name} labels={labels} caption={<strong>{name}</strong>} />
);
