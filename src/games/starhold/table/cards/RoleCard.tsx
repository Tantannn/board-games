import { roleSprite } from '../../assets';
import { slotOf, type RoleId } from '../../constants';
import { t } from '../../messages';
import { ROLE_ICON } from './roleIcons';
import { useInspect } from './inspect';
import { IconButton, Pressable } from '@/ui';

interface RoleCardProps {
  readonly id: RoleId;
  readonly selected?: boolean;
  readonly onClick: () => void;
}

// A role tile: the printed card when there is art, a text tile otherwise. Zoom always opens the description.
export const RoleCard = ({ id, selected = false, onClick }: RoleCardProps) => {
  const inspect = useInspect();

  const name = t(`role.${id}`);
  const zoom = () => inspect({ kind: 'role', id });
  // Single click picks the role; double click zooms.
  const press = { onClick, onDoubleClick: zoom };
  const art = roleSprite(id);
  const tile = art === null ? (
    <Pressable className={`sh-role ${selected ? 'sh-role-on' : ''}`} aria-pressed={selected} {...press}>
      <span className="sh-role-num">{slotOf(id)}</span>
      <span className="sh-role-name">{ROLE_ICON[id]} {name}</span>
      <span className="sh-role-text">{t(`role.${id}.text`)}</span>
    </Pressable>
  ) : (
    <Pressable className={`sh-art ${selected ? 'sh-art-on' : ''}`} aria-pressed={selected} title={`${name}: ${t(`role.${id}.text`)}`}
      aria-label={`${t('roleBadge', { n: slotOf(id) })}: ${name}. ${t(`role.${id}.text`)}`} {...press}>
      <img src={art} alt="" loading="lazy" draggable={false} />
    </Pressable>
  );

  return (
    <div className="sh-card-wrap">
      {tile}
      {art !== null && (
        <p className="sh-role-caption">
          <strong>{name}</strong>
          <span>{t(`role.${id}.text`)}</span>
        </p>
      )}
      <IconButton className="ui-card-zoom" label={t('zoom', { name })} onClick={zoom}><span aria-hidden="true">🔍</span></IconButton>
    </div>
  );
};
