import { SECTOR_BY_ID, type SectorId } from '../../constants';
import { t } from '../../messages';
import { useInspect } from './inspect';
import { Pressable } from '@/ui';

interface SectorCardProps {
  readonly id: SectorId;
  readonly selected?: boolean;
  readonly onClick?: (() => void) | undefined;
}

// A sector tile: cost, name, type and the rule text. Clickable tiles are real buttons.
export const SectorCard = ({ id, selected = false, onClick }: SectorCardProps) => {
  const inspect = useInspect();

  const def = SECTOR_BY_ID[id];
  // Basic sectors have no effect of their own: say what their type is worth.
  const own = t(`sector.${id}.text`);
  const text = own !== '' ? own : def.type === 'experimental' ? '' : t(`typeHint.${def.type}`);
  const body = (
    <>
      <span className="sh-card-top">
        <span className="sh-card-cost">{def.cost}</span>
        <span className="sh-card-name">{t(`sector.${id}`)}</span>
      </span>
      <span className="sh-card-type">{t(`type.${def.type}`)}</span>
      {text !== '' && <span className="sh-card-text">{text}</span>}
    </>
  );
  const cls = `sh-card sh-type-${def.type} ${selected ? 'sh-card-on' : ''}`;
  const card = onClick
    ? <Pressable className={cls} aria-pressed={selected} onClick={onClick}>{body}</Pressable>
    : <div className={cls}>{body}</div>;
  return (
    <div className="sh-card-wrap">
      {card}
      <Pressable className="sh-zoom" aria-label={t('zoom', { name: t(`sector.${id}`) })} title={t('zoom', { name: t(`sector.${id}`) })}
        onClick={() => inspect({ kind: 'sector', id })}>🔍</Pressable>
    </div>
  );
};
