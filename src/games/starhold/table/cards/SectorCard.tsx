import { sectorSprite } from '../../assets';
import { SECTOR_BY_ID, type SectorId } from '../../constants';
import { t } from '../../messages';
import { useInspect } from './inspect';
import { IconButton, Pressable } from '@/ui';

interface SectorCardProps {
  readonly id: SectorId;
  readonly selected?: boolean;
  readonly onClick?: (() => void) | undefined;
}

// A sector card: the printed art carries cost, name and rule text; the label repeats them for screen readers.
export const SectorCard = ({ id, selected = false, onClick }: SectorCardProps) => {
  const inspect = useInspect();

  const def = SECTOR_BY_ID[id];
  const name = t(`sector.${id}`);
  // Basic sectors have no effect of their own: say what their type is worth.
  const own = t(`sector.${id}.text`);
  const text = own !== '' || def.type === 'experimental' ? own : t(`typeHint.${def.type}`);
  const label = [name, t(`type.${def.type}`), t('cost', { n: def.cost }), text].filter((s) => s !== '').join('. ');
  const cls = `sh-art sh-type-${def.type} ${selected ? 'sh-art-on' : ''}`;
  const art = <img src={sectorSprite(id)} alt="" loading="lazy" draggable={false} />;
  const zoom = () => inspect({ kind: 'sector', id });
  // A card with its own action keeps single click for it and zooms on double click.
  const card = onClick
    ? <Pressable className={cls} aria-label={label} title={label} aria-pressed={selected} onClick={onClick} onDoubleClick={zoom}>{art}</Pressable>
    : <Pressable className={cls} aria-label={label} title={label} onClick={zoom}>{art}</Pressable>;
  return (
    <div className="sh-card-wrap">
      {card}
      <IconButton className="ui-card-zoom" label={t('zoom', { name })} onClick={zoom}><span aria-hidden="true">🔍</span></IconButton>
    </div>
  );
};
