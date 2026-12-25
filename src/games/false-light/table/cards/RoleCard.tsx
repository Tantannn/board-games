import { cardArt } from '../../assets';
import { ROLE_GLYPH, type Role } from '../../constants';
import { t } from '../../messages';

interface RoleCardProps {
  /** Null = face-down. */
  readonly role: Role | null;
}

export const RoleCard = ({ role }: RoleCardProps) => {
  const art = cardArt(role);
  const name = role === null ? t('faceDown') : t(`role.${role}`);
  const look = role === null ? 'fl-card-back' : `fl-card-${role}`;

  if (art === null) {
    return (
      <span className={`fl-card ${look}`}>
        <span className="fl-card-glyph" aria-hidden="true">{role === null ? '🌊' : ROLE_GLYPH[role]}</span>
        <span className="fl-card-name">{name}</span>
      </span>
    );
  }
  return (
    <span className={`fl-card fl-card-art ${look}`}>
      <img src={art} alt={role === null ? name : ''} draggable={false} />
      {role !== null && <span className="fl-card-name">{name}</span>}
    </span>
  );
};
