import { Pressable } from '@/ui';
import { cardBack, roleArt } from '../../assets';
import { ROLE_GLYPH, type Role } from '../../constants';
import { nameOf, t } from '../../messages';

interface RoleCardProps {
  /** Null = face-down card of someone else. */
  readonly role: Role | null;
  readonly revealed?: boolean;
  readonly mini?: boolean;
  readonly selected?: boolean;
  readonly onClick?: () => void;
}

const FaceDown = ({ back }: { readonly back: string | null }) => (back
  ? <img className="cd-back-art" src={back} alt={t('hidden')} />
  : <span className="cd-back-mark" aria-label={t('hidden')}>♛</span>);

const CardFace = ({ role, mini }: { readonly role: Role; readonly mini: boolean }) => {
  const art = roleArt(role);
  return (
    <>
      <span className={`cd-seal ${art ? 'cd-seal-art' : ''}`}>
        {art ? <img src={art} alt="" /> : <span aria-hidden="true">{ROLE_GLYPH[role]}</span>}
      </span>
      <strong className="cd-role-name">{nameOf('role', role)}</strong>
      {!mini && (
        <>
          <em className="cd-role-sub">{t(`role.${role}.sub`)}</em>
          <span className="cd-role-rule">
            {t(`role.${role}.action`)}<br />{t(`role.${role}.block`)}
          </span>
        </>
      )}
    </>
  );
};

export const RoleCard = ({ role, revealed = false, mini = false, selected = false, onClick }: RoleCardProps) => {
  const back = cardBack();
  const cls = `cd-card ${mini ? 'cd-card-mini' : ''} ${role === null ? 'cd-card-back' : `cd-r-${role}`} ${revealed ? 'cd-card-dead' : ''}`;
  const body = role === null ? <FaceDown back={back} /> : <CardFace role={role} mini={mini} />;
  const stamp = revealed ? <span className="cd-stamp">{t('revealedStamp')}</span> : null;
  if (!onClick) return <div className={cls}>{body}{stamp}</div>;
  return <Pressable className={cls} aria-pressed={selected} onClick={onClick}>{body}{stamp}</Pressable>;
};
